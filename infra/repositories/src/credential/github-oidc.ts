import { Array as Arr, Effect, Option, Record, Schema, String as Str, pipe } from "effect";
import { decodeProtectedHeader, jwtVerify } from "jose";

import type { AppStoreEnv } from "#/api/index.ts";
import { CREDENTIAL_BROKER_AUDIENCE } from "#/config/index.ts";

import type { GitHubGrant } from "./credential-grants.ts";
import { ISSUER, keysFor } from "./github-jwks.ts";
import type { JwksUnavailable } from "./github-jwks.ts";

/** @hime5 repositories.github-oidc.owner */
export const OWNER = "masseater";

/** @hime5 repositories.github-oidc.owner-id */
export const OWNER_ID = "62135405";

export const ownerId = (): typeof OWNER_ID => OWNER_ID;

/** @hime5 repositories.github-oidc.trusted-events */
const TRUSTED_EVENTS: ReadonlySet<string> = new Set([
  "push",
  "schedule",
  "workflow_dispatch",
  "repository_dispatch",
]);

/** @hime5 repositories.github-oidc.algorithms */
const ALGORITHMS = ["RS256"];

/** @hime5 repositories.github-oidc.default-branch */
const DEFAULT_BRANCH = "refs/heads/main";

/** @hime5 repositories.github-oidc.claims */
export const Claims = Schema.Struct({
  repository_owner: Schema.String,
  repository_owner_id: Schema.String,
  repository: Schema.String,
  repository_id: Schema.String,
  event_name: Schema.String,
  ref: Schema.String,
  run_id: Schema.String,
  run_attempt: Schema.String,
  workflow_ref: Schema.String,
  environment: Schema.optionalKey(Schema.String),
});

const taggedError = Schema.TaggedError;

export class Rejected extends taggedError<Rejected, { readonly brand: unique symbol }>()(
  "Rejected",
  {
    reason: Schema.String,
  },
) {}

const bearer = (request: Request): string => {
  const header = request.headers.get("authorization") ?? "";
  if (Str.startsWith("Bearer ")(header)) {
    return Str.slice("Bearer ".length)(header);
  }
  return header;
};

/** @hime5 repositories.github-oidc.trusted-claims */
const TRUSTED_CLAIMS = {
  repository_owner_id: OWNER_ID,
  repository_owner: OWNER,
  ref: DEFAULT_BRANCH,
} as const;

const isTrusted = (claims: typeof Claims.Type): boolean =>
  Arr.every(Record.toEntries(TRUSTED_CLAIMS), ([key, value]) => claims[key] === value) &&
  TRUSTED_EVENTS.has(claims.event_name);

/** @hime5 repositories.github-oidc.verify-error */
export type VerifyError = Rejected | JwksUnavailable | Schema.SchemaError;

/** @hime5 repositories.github-oidc.signed-request */
export type SignedRequest = Readonly<{ request: Request; env: AppStoreEnv }>;

const rejected = (error: unknown): Rejected => Rejected.make({ reason: String(error) });

export const verify = ({
  request,
  env,
}: SignedRequest): Effect.Effect<typeof Claims.Type, VerifyError> =>
  Effect.gen(function* verifyClaims() {
    const token = bearer(request);
    const header = yield* Effect.try({ try: () => decodeProtectedHeader(token), catch: rejected });
    const keys = yield* keysFor(env, Option.fromNullishOr(header.kid));
    const { payload } = yield* Effect.tryPromise({
      try: () =>
        jwtVerify(token, keys, {
          issuer: ISSUER,
          audience: CREDENTIAL_BROKER_AUDIENCE,
          algorithms: ALGORITHMS,
        }),
      catch: rejected,
    });
    const claims = yield* Schema.decodeUnknownEffect(Claims)(payload);
    if (!isTrusted(claims)) {
      return yield* Rejected.make({
        reason: `rejected ${claims.repository} at ${claims.ref} on ${claims.event_name}`,
      });
    }
    return claims;
  });

export const repositoryName = (claims: typeof Claims.Type): string =>
  Str.replace(`${OWNER}/`, "")(claims.repository);

export const grantKeys = (claims: typeof Claims.Type): readonly string[] =>
  pipe(
    Option.fromNullishOr(claims.environment),
    Option.map((environment) => [`${claims.repository_id}/${environment}`, claims.repository_id]),
    Option.getOrElse(() => [claims.repository_id]),
  );

/** @hime5 repositories.github-oidc.workflows-directory */
const WORKFLOWS_DIRECTORY = "/.github/workflows/";

export const workflowFile = (claims: typeof Claims.Type): Option.Option<string> =>
  pipe(
    Str.split("@")(claims.workflow_ref),
    Arr.head,
    Option.filter(Str.includes(WORKFLOWS_DIRECTORY)),
    Option.map(Str.split("/")),
    Option.flatMap(Arr.last),
  );

export const workflowGrant =
  (workflows: Readonly<Record<string, Readonly<Record<string, string>>>>) =>
  (
    claims: typeof Claims.Type,
  ): Option.Option<
    Readonly<{
      permissions: Readonly<Record<string, string>>;
      repositories: string[];
    }>
  > =>
    pipe(
      workflowFile(claims),
      Option.flatMap((file) => Option.fromNullishOr(workflows[file])),
      Option.map((permissions) => ({ permissions, repositories: [repositoryName(claims)] })),
    );

/** @hime5 repositories.github-oidc.git-hub-grant-table */
export interface GitHubGrantTable {
  readonly github: Readonly<Record<string, GitHubGrant>>;
  readonly workflows: Readonly<Record<string, Readonly<Record<string, string>>>>;
}

const environmentGrant =
  (github: GitHubGrantTable["github"]) =>
  (claims: typeof Claims.Type): Option.Option<GitHubGrant> =>
    pipe(
      Option.fromNullishOr(claims.environment),
      Option.flatMap((environment) =>
        Option.fromNullishOr(github[`${claims.repository_id}/${environment}`]),
      ),
    );

export const githubGrantOf =
  ({ github, workflows }: GitHubGrantTable) =>
  (claims: typeof Claims.Type): Option.Option<GitHubGrant> =>
    pipe(
      environmentGrant(github)(claims),
      Option.orElse(() => workflowGrant(workflows)(claims)),
      Option.orElse(() => Option.fromNullishOr(github[claims.repository_id])),
    );

export const sourceWorkflows =
  <Failure, Context>({
    workflows,
    isSource,
  }: Readonly<{
    workflows: Readonly<Record<string, Readonly<Record<string, string>>>>;
    isSource: (repository: string) => Effect.Effect<boolean, Failure, Context>;
  }>) =>
  (
    claims: typeof Claims.Type,
  ): Effect.Effect<Readonly<Record<string, Readonly<Record<string, string>>>>, Failure, Context> =>
    Option.match(workflowGrant(workflows)(claims), {
      onNone: () => Effect.succeed(workflows),
      onSome: () =>
        isSource(repositoryName(claims)).pipe(
          Effect.map((source) => {
            if (source) {
              return workflows;
            }
            return {};
          }),
        ),
    });

export const isSharedGranted =
  (shared: Readonly<Record<string, readonly string[]>>) =>
  (claims: typeof Claims.Type): boolean =>
    Option.exists(workflowFile(claims), (file) =>
      Arr.some(grantKeys(claims), (key) => Arr.contains(shared[key] ?? [], file)),
    );

export const isGranted =
  (
    grants: Readonly<{
      repositories: Readonly<Record<string, string>>;
      github: Readonly<Record<string, unknown>>;
      workflows: Readonly<Record<string, Readonly<Record<string, string>>>>;
      npm: readonly string[];
      shared: Readonly<Record<string, readonly string[]>>;
    }>,
  ) =>
  (claims: typeof Claims.Type): boolean =>
    Arr.some(
      grantKeys(claims),
      (key) =>
        Record.has(grants.repositories, key) ||
        Record.has(grants.github, key) ||
        Arr.contains(grants.npm, key),
    ) ||
    Option.isSome(workflowGrant(grants.workflows)(claims)) ||
    isSharedGranted(grants.shared)(claims);
