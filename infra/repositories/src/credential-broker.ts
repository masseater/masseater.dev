import { createToken } from "@distilled.cloud/cloudflare/accounts";
import type { CloudflareOpContext, CreateTokenError } from "@distilled.cloud/cloudflare/accounts";
import { runner } from "@r_masseater/workers-otel/workers-tracing/effect";
import {
  Array as Arr,
  DateTime,
  Effect,
  Layer,
  Logger,
  Option,
  Schema,
  String as Str,
  flow,
  pipe,
} from "effect";

import {
  issueHubSecrets,
  issueKinds,
  issueSharedKeys,
  selectKinds,
  route,
  Rejected,
  grantKeys,
  isGranted,
  repositoryName,
  sourceWorkflows,
  verify,
  githubGrantOf,
  expandProfiles,
} from "#/credential/index.ts";
import type { GitHubAppFailed, Claims, Issued } from "#/credential/index.ts";
import { issueAppPassword } from "#/issue-app-password/index.ts";
import { ISSUED_TOKEN_PREFIX, cloudflare, issuedToken } from "#/issue-cloudflare-token/index.ts";
import type { TokenValueMissing } from "#/issue-cloudflare-token/index.ts";
import { mintGitHubToken, ownsSource } from "#/mint-github-token/index.ts";

import type { CredentialBrokerEnv } from "./credential-broker-env.ts";
import { scheduledJobs } from "./scheduled-jobs.ts";
import { sideRoute } from "./side-routes.ts";

/** @hime5 repositories.credential-broker.token-lifetime */
const TOKEN_LIFETIME = { hours: 1 } as const;

/** @hime5 repositories.credential-broker.permission-groups */
const PermissionGroups = Schema.Struct({ id: Schema.String }).pipe(Schema.Array, Schema.mutable);

/** @hime5 repositories.credential-broker.policy */
const Policy = Schema.Struct({
  effect: Schema.Literal("allow"),
  permissionGroups: PermissionGroups,
  resources: Schema.Record(Schema.String, Schema.String),
});

/** @hime5 repositories.credential-broker.policies */
const Policies = Policy.pipe(Schema.Array, Schema.mutable);

/** @hime5 repositories.credential-broker.permissions */
const Permissions = Schema.Record(Schema.String, Schema.String);

/** @hime5 repositories.credential-broker.repository-names */
const RepositoryNames = Schema.String.pipe(Schema.Array, Schema.mutable);

/** @hime5 repositories.credential-broker.git-hub-grant */
const GitHubGrant = Schema.Struct({
  permissions: Permissions,
  repositories: Schema.optionalKey(RepositoryNames),
});

/** @hime5 repositories.credential-broker.profiles */
const Profiles = Schema.Record(Schema.String, Policies);

/** @hime5 repositories.credential-broker.stored-profile */
const StoredProfile = Schema.Struct({
  base: Schema.optionalKey(Schema.String),
  policies: Policies,
});

/** @hime5 repositories.credential-broker.stored-profiles */
const StoredProfiles = Schema.fromJsonString(Schema.Record(Schema.String, StoredProfile));

const decodeProfiles = (json: string): Effect.Effect<typeof Profiles.Type, Schema.SchemaError> =>
  Schema.decodeEffect(StoredProfiles)(json).pipe(
    Effect.map(expandProfiles),
    Effect.flatMap(Schema.decodeUnknownEffect(Profiles)),
  );

/** @hime5 repositories.credential-broker.string-list */
const StringList = Schema.Array(Schema.String);

/** @hime5 repositories.credential-broker.grants */
const Grants = Schema.fromJsonString(
  Schema.Struct({
    repositories: Schema.Record(Schema.String, Schema.String),
    github: Schema.Record(Schema.String, GitHubGrant),
    npm: Schema.Array(Schema.String),
    atproto: Schema.Array(Schema.String),
    secrets: Schema.Record(Schema.String, StringList),
    shared: Schema.Record(Schema.String, StringList),
  }),
);

/** @hime5 repositories.credential-broker.logger */
const logger = Logger.layer([Logger.withLeveledConsole(Logger.formatStructured)]);

/** @hime5 repositories.credential-broker.two-digits */
const TWO_DIGITS = 2;

/** @hime5 repositories.credential-broker.four-digits */
const FOUR_DIGITS = 4;

const padTwo = (value: number): string => Str.padStart(TWO_DIGITS, "0")(String(value));

const formatUtcSeconds = (dateTime: DateTime.DateTime): string => {
  const parts = DateTime.toPartsUtc(dateTime);
  const year = Str.padStart(FOUR_DIGITS, "0")(String(parts.year));
  return `${year}-${padTwo(parts.month)}-${padTwo(parts.day)}T${padTwo(parts.hour)}:${padTwo(parts.minute)}:${padTwo(parts.second)}Z`;
};

const toTokenTime = flow(DateTime.add(TOKEN_LIFETIME), formatUtcSeconds);

/** @hime5 repositories.credential-broker.expiry */
const expiry: Effect.Effect<string> = DateTime.now.pipe(Effect.map(toTokenTime));

/** @hime5 repositories.credential-broker.broker-context */
type BrokerContext = CloudflareOpContext;

/** @hime5 repositories.credential-broker.issue-error */
type IssueError = CreateTokenError | GitHubAppFailed | Schema.SchemaError | TokenValueMissing;

const isListed = (claims: typeof Claims.Type, listed: readonly string[]): boolean =>
  Arr.some(grantKeys(claims), (key) => Arr.contains(listed, key));

/** @hime5 repositories.credential-broker.workflow-grants */
const WorkflowGrants = Schema.fromJsonString(Schema.Record(Schema.String, Permissions));

const decodeGrants = (
  env: CredentialBrokerEnv,
): Effect.Effect<
  typeof Grants.Type &
    Readonly<{ profiles: typeof Profiles.Type; workflows: typeof WorkflowGrants.Type }>,
  Schema.SchemaError
> =>
  Effect.all(
    {
      grants: Schema.decodeEffect(Grants)(env.GRANTS),
      profiles: decodeProfiles(env.GRANT_PROFILES),
      workflows: Schema.decodeEffect(WorkflowGrants)(env.WORKFLOW_GRANTS),
    },
    { concurrency: 1 },
  ).pipe(Effect.map(({ grants, profiles, workflows }) => ({ ...grants, profiles, workflows })));

const issueCloudflareToken = (
  env: CredentialBrokerEnv,
  claims: typeof Claims.Type,
): Effect.Effect<Option.Option<Issued>, IssueError, CloudflareOpContext> =>
  Effect.gen(function* createCloudflareToken() {
    const repository = repositoryName(claims);
    const grants = yield* decodeGrants(env);
    const policies = Arr.findFirst(grantKeys(claims), (key) =>
      Option.fromNullishOr(grants.profiles[grants.repositories[key] ?? ""]),
    );
    if (Option.isNone(policies)) {
      return Option.none();
    }
    const created = yield* createToken({
      accountId: env.ACCOUNT_ID,
      name: `${ISSUED_TOKEN_PREFIX}${repository}:${claims.run_id}:${claims.run_attempt}`,
      policies: policies.value,
      expiresOn: yield* expiry,
    });
    yield* Effect.logInfo("credential.issued").pipe(
      Effect.annotateLogs({ repository, runId: claims.run_id, tokenId: created.id }),
    );
    const token = yield* issuedToken(created);
    return Option.some({ token, accountId: env.ACCOUNT_ID });
  });

const issueGitHubToken = (
  env: CredentialBrokerEnv,
  claims: typeof Claims.Type,
  workflows: typeof WorkflowGrants.Type,
): Effect.Effect<Option.Option<Issued>, IssueError> =>
  Effect.gen(function* createGitHubToken() {
    const grants = yield* decodeGrants(env);
    const grant = githubGrantOf({ github: grants.github, workflows })(claims);
    if (Option.isNone(grant)) {
      return Option.none();
    }
    const minted = yield* Effect.promise(() => mintGitHubToken({ env, grant: grant.value }));
    return pipe(
      minted,
      Option.map((githubToken) => ({ githubToken })),
    );
  });

const issueNpmToken = (
  env: CredentialBrokerEnv,
  claims: typeof Claims.Type,
): Effect.Effect<Option.Option<Issued>, Schema.SchemaError> =>
  decodeGrants(env).pipe(
    Effect.flatMap((grants) =>
      Option.fromNullishOr(env.NPM_TOKEN).pipe(
        Option.filter(() => isListed(claims, grants.npm)),
        Option.match({
          onNone: () => Effect.succeedNone,
          onSome: (secret) =>
            Effect.promise(() => secret.get()).pipe(
              Effect.map((npmToken) => Option.some({ npmToken })),
            ),
        }),
      ),
    ),
  );

const issueAtproto = (
  env: CredentialBrokerEnv,
  claims: typeof Claims.Type,
): Effect.Effect<Option.Option<Issued>, Schema.SchemaError> =>
  decodeGrants(env).pipe(
    Effect.flatMap((grants) =>
      issueAppPassword({ env, granted: isListed(claims, grants.atproto) }),
    ),
  );

const hubSecrets = (
  env: CredentialBrokerEnv,
  claims: typeof Claims.Type,
): Effect.Effect<Option.Option<Issued>, Schema.SchemaError> =>
  decodeGrants(env).pipe(
    Effect.flatMap((grants) => issueHubSecrets({ secrets: env, grants: grants.secrets, claims })),
  );

const sharedKeys = (
  env: CredentialBrokerEnv,
  claims: typeof Claims.Type,
): Effect.Effect<Option.Option<Issued>, Schema.SchemaError> =>
  decodeGrants(env).pipe(
    Effect.flatMap((grants) =>
      issueSharedKeys({ token: env.CLAUDE_CODE_OAUTH_TOKEN, grants: grants.shared, claims }),
    ),
  );

/** @hime5 repositories.credential-broker.bad-request */
const BAD_REQUEST = 400;

const issue = (
  request: Request,
  env: CredentialBrokerEnv,
): Effect.Effect<Response, never, BrokerContext> =>
  Effect.gen(function* issueToken() {
    const claims = yield* verify({ request, env });
    const listed = yield* decodeGrants(env);
    const workflows = yield* sourceWorkflows({
      workflows: listed.workflows,
      isSource: (repository) => Effect.promise(() => ownsSource({ env, repository })),
    })(claims);
    if (!isGranted({ ...listed, workflows })(claims)) {
      return yield* Rejected.make({ reason: `no grant for ${claims.repository}` });
    }
    const kinds = yield* selectKinds(new URL(request.url).searchParams);
    const issued = yield* issueKinds({
      kinds,
      issuers: {
        cloudflare: issueCloudflareToken(env, claims),
        github: issueGitHubToken(env, claims, workflows),
        npm: issueNpmToken(env, claims),
        atproto: issueAtproto(env, claims),
        shared: sharedKeys(env, claims),
        secrets: hubSecrets(env, claims),
      },
    });
    return Response.json(issued);
  }).pipe(
    Effect.catchTags({
      Rejected: (rejected) =>
        Effect.logWarning("credential.unauthorized").pipe(
          Effect.annotateLogs({ reason: rejected.reason }),
          Effect.as(new Response("", { status: 401 })),
        ),
      UnknownKind: ({ names }) =>
        Effect.logWarning("credential.unknown_kind").pipe(
          Effect.annotateLogs({ names }),
          Effect.as(new Response("", { status: BAD_REQUEST })),
        ),
    }),
    Effect.catchCause((cause) =>
      Effect.logError("credential.failed", cause).pipe(
        Effect.as(new Response("", { status: 502 })),
      ),
    ),
  );

const handle = (
  request: Request,
  env: CredentialBrokerEnv,
): Effect.Effect<Response, never, BrokerContext> =>
  Option.match(route({ request, env }), {
    onNone: () =>
      pipe(
        sideRoute({ request, env }),
        Option.getOrElse(() => issue(request, env)),
      ),
    onSome: (handled) =>
      handled.pipe(
        Effect.catchCause((cause) =>
          Effect.logError("github_app.failed", cause).pipe(
            Effect.as(new Response("", { status: 502 })),
          ),
        ),
      ),
  });

const run = <Value>(
  env: CredentialBrokerEnv,
  effect: Effect.Effect<Value, never, BrokerContext>,
): Promise<Value> => runner(Layer.mergeAll(logger, cloudflare(env)))(effect);

/** @hime5 repositories.credential-broker.worker */
const worker = {
  fetch: (request: Request, env: CredentialBrokerEnv): Promise<Response> =>
    run(env, handle(request, env)),
  scheduled: (controller: Readonly<{ cron: string }>, env: CredentialBrokerEnv): Promise<void> =>
    run(env, scheduledJobs({ cron: controller.cron, env })),
};

export { AccessOAuth } from "#/access-oauth/index.ts";
export { ClaudeMeter } from "./claude-meter.ts";
export { ClaudeRoutine } from "#/run-claude-routine/index.ts";
export { CredentialStatus } from "./credential-status.ts";
export { AgentGitHub, SloppediaGitHub } from "#/mint-github-token/index.ts";
export { Tailnet } from "./tailnet.ts";
export default worker;
