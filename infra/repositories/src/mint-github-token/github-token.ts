import { Credentials } from "@distilled.cloud/github";
import type { GithubOpContext } from "@distilled.cloud/github";
import { createInstallationAccessToken, getUserInstallation } from "@distilled.cloud/github/apps";
import type {
  CreateInstallationAccessTokenError,
  Installation,
} from "@distilled.cloud/github/apps";
import { runner } from "@r_masseater/workers-otel/workers-tracing/effect";
import { DateTime, Effect, Layer, Logger, Option, Schema, pipe } from "effect";
import { layer as fetchHttpClient } from "effect/http/FetchHttpClient";

import {
  AGENT_PERMISSIONS,
  MASSEATER_DEV_GITHUB_GRANT,
  gitHubAppCredentials,
  readApp,
  OWNER,
} from "#/credential/index.ts";
import type {
  AppStoreEnv,
  GitHubGrant,
  GitHubAppEnv,
  GitHubAppFailed,
} from "#/credential/index.ts";
import { plainSecret } from "#/plain-secret.ts";

import {
  AgentRequest,
  INVALID_REQUEST,
  failedToken,
  failureMessage,
  ungrantedToken,
} from "./agent-token.ts";
import type { AgentToken, AgentTokenRequest } from "./agent-token.ts";
import { DISPATCH_REPOSITORY, EXPOSURE, taskOf } from "./dispatched.ts";
import type { Dispatched } from "./dispatched.ts";
import { installationCredentials, isSourceRepository } from "./installation-repository.ts";

/** @hime5 repositories.github-token.mint-input */
export type MintInput = Readonly<{ env: GitHubAppEnv; grant: GitHubGrant }>;

/** @hime5 repositories.github-token.logger */
const logger = Logger.layer([Logger.withLeveledConsole(Logger.formatStructured)]);

/** @hime5 repositories.github-token.find-installation */
const findInstallation: Effect.Effect<
  Option.Option<Installation>,
  never,
  GithubOpContext
> = getUserInstallation({ username: OWNER }).pipe(
  Effect.tapError((failure) => Effect.logWarning("github_app.not_installed", failure)),
  Effect.option,
);

const installationOf = (
  env: AppStoreEnv,
): Effect.Effect<Option.Option<Installation>, GitHubAppFailed, GithubOpContext> =>
  readApp(env).pipe(
    Effect.flatMap(
      Option.match({
        onNone: () => Effect.logWarning("github_app.missing").pipe(Effect.as(Option.none())),
        onSome: () => findInstallation,
      }),
    ),
  );

const repositoriesOf = (grant: GitHubGrant): Readonly<{ repositories?: string[] }> =>
  Option.match(Option.fromNullishOr(grant.repositories), {
    onNone: () => ({}),
    onSome: (repositories) => ({ repositories: [...repositories] }),
  });

const mint = ({
  env,
  grant,
}: MintInput): Effect.Effect<Option.Option<string>, GitHubAppFailed, GithubOpContext> =>
  Effect.gen(function* mintToken() {
    const installation = yield* installationOf(env);
    if (Option.isNone(installation)) {
      return Option.none<string>();
    }
    const minted = yield* createInstallationAccessToken({
      installation_id: installation.value.id,
      permissions: { ...grant.permissions },
      ...repositoriesOf(grant),
    }).pipe(
      Effect.tapError((failure) => Effect.logWarning("github_app.token_failed", failure)),
      Effect.option,
    );
    return pipe(
      minted,
      Option.map(({ token }) => plainSecret(token)),
    );
  });

const runMint = <Value>(
  env: AppStoreEnv,
  effect: Effect.Effect<Value, never, GithubOpContext>,
): Promise<Value> =>
  runner(Layer.mergeAll(logger, fetchHttpClient, gitHubAppCredentials(env)))(effect);

const dispatchAs = (
  { name, send }: Dispatched,
  token: string,
): Effect.Effect<void, never, GithubOpContext> =>
  Effect.gen(function* dispatchWithToken() {
    const now = yield* DateTime.now;
    const credentials = installationCredentials({ token, issuedAt: DateTime.toEpochMillis(now) });
    yield* send.pipe(Effect.provideService(Credentials, credentials));
    yield* Effect.logInfo(`${name}.dispatched`);
  });

const dispatch = (
  env: GitHubAppEnv,
  dispatched: Dispatched,
): Effect.Effect<void, never, GithubOpContext> =>
  mint({
    env,
    grant: { permissions: dispatched.permissions, repositories: [DISPATCH_REPOSITORY] },
  }).pipe(
    Effect.flatMap(
      Option.match({
        onNone: () => Effect.logError(`${dispatched.name}.dispatch_unauthorized`),
        onSome: (token) => dispatchAs(dispatched, token),
      }),
    ),
    Effect.catchCause((cause) => Effect.logError(`${dispatched.name}.dispatch_failed`, cause)),
  );

export const dispatchExposure = (env: GitHubAppEnv): Promise<void> =>
  runMint(env, dispatch(env, EXPOSURE));

export const dispatchTask = (env: GitHubAppEnv, task: string): Promise<void> =>
  runMint(env, dispatch(env, taskOf(task)));

export const mintGitHubToken = (input: MintInput): Promise<Option.Option<string>> =>
  runMint(input.env, mint(input).pipe(Effect.orDie));

/** @hime5 repositories.github-token.source-input */
export type SourceInput = Readonly<{ env: GitHubAppEnv; repository: string }>;

const isSource = ({
  env,
  repository,
}: SourceInput): Effect.Effect<boolean, GitHubAppFailed, GithubOpContext> =>
  mint({ env, grant: { permissions: { metadata: "read" }, repositories: [repository] } }).pipe(
    Effect.flatMap(
      Option.match({
        onNone: () => Effect.succeed(false),
        onSome: (token) => Effect.promise(() => isSourceRepository({ token, repository })),
      }),
    ),
  );

export const ownsSource = (input: SourceInput): Promise<boolean> =>
  runMint(input.env, isSource(input).pipe(Effect.orDie));

/** @hime5 repositories.github-token.bad-gateway */
const BAD_GATEWAY = 502;

const sloppediaToken = (env: GitHubAppEnv): Effect.Effect<Response, never, GithubOpContext> =>
  mint({ env, grant: MASSEATER_DEV_GITHUB_GRANT }).pipe(
    Effect.map(
      Option.match({
        onNone: () => new Response("", { status: BAD_GATEWAY }),
        onSome: (token) => new Response(token),
      }),
    ),
    Effect.catchCause((cause) =>
      Effect.logError("github_app.sloppedia_failed", cause).pipe(
        Effect.as(new Response("", { status: BAD_GATEWAY })),
      ),
    ),
  );

export const sloppediaResponse = (env: GitHubAppEnv): Promise<Response> =>
  runMint(env, sloppediaToken(env));

/** @hime5 repositories.github-token.not-installed */
const NOT_INSTALLED = "the GitHub App is not set up or not installed on the owner's account";

const agentToken = (
  env: AppStoreEnv,
  { repository, mode }: AgentTokenRequest,
): Effect.Effect<
  AgentToken,
  GitHubAppFailed | CreateInstallationAccessTokenError,
  GithubOpContext
> =>
  Effect.gen(function* mintAgent() {
    const installation = yield* installationOf(env);
    if (Option.isNone(installation)) {
      return failedToken(NOT_INSTALLED);
    }
    const ungranted = ungrantedToken(AGENT_PERMISSIONS[mode], installation.value.permissions);
    if (Option.isSome(ungranted)) {
      return ungranted.value;
    }
    const minted = yield* createInstallationAccessToken({
      installation_id: installation.value.id,
      permissions: { ...AGENT_PERMISSIONS[mode] },
      repositories: [repository],
    });
    yield* Effect.logInfo("github_app.agent_token_minted");
    const issued: AgentToken = {
      status: "ok",
      repository,
      mode,
      token: plainSecret(minted.token),
      expiresAt: minted.expires_at,
    };
    return issued;
  });

const refused = (
  failure: GitHubAppFailed | CreateInstallationAccessTokenError,
): Effect.Effect<AgentToken> =>
  Effect.logWarning("github_app.agent_token_failed", failure).pipe(
    Effect.as(pipe(failure, failureMessage, failedToken)),
  );

const agentTokenFor = (
  env: AppStoreEnv,
  request: AgentTokenRequest,
): Effect.Effect<AgentToken, never, GithubOpContext> =>
  agentToken(env, request).pipe(
    Effect.matchEffect({ onFailure: refused, onSuccess: Effect.succeed }),
    Effect.annotateLogs({ repository: request.repository, mode: request.mode }),
  );

export const mintAgentToken = ({
  env,
  request,
}: Readonly<{ env: AppStoreEnv; request: unknown }>): Promise<AgentToken> =>
  runMint(
    env,
    Schema.decodeUnknownEffect(AgentRequest)(request).pipe(
      Effect.matchEffect({
        onFailure: () => Effect.succeed(failedToken(INVALID_REQUEST)),
        onSuccess: (decoded) => agentTokenFor(env, decoded),
      }),
    ),
  );
