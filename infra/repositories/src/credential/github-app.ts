import { Credentials, DEFAULT_API_BASE_URL } from "@distilled.cloud/github/Credentials";
import { Octokit } from "@octokit/rest";
import { Effect, Layer, Option, Redacted, Schema, String as Str, pipe } from "effect";
import githubAppJwt from "universal-github-app-jwt";

import { readSealed, writeSealed } from "#/api/index.ts";
import type { AppStoreEnv } from "#/api/index.ts";
import { GITHUB_APP_NAME } from "#/config/index.ts";
import { toPkcs8 } from "#/pkcs8.ts";

import { GITHUB_APP_PERMISSIONS } from "./credential-grants.ts";
import type { JwksEnv } from "./github-jwks.ts";
import { OWNER_ID, verify } from "./github-oidc.ts";

/** @hime5 repositories.github-app.app-key */
export const APP_KEY = "app";

/** @hime5 repositories.github-app.setup-path */
export const SETUP_PATH = "/github-app";

/** @hime5 repositories.github-app.finish-path */
const FINISH_PATH = `${SETUP_PATH}/callback`;

/** @hime5 repositories.github-app.import-path */
const IMPORT_PATH = `${SETUP_PATH}/import`;

/** @hime5 repositories.github-app.homepage */
const HOMEPAGE = "https://masseater.dev";

/** @hime5 repositories.github-app.install-url */
const INSTALL_URL = `https://github.com/apps/${GITHUB_APP_NAME}/installations/new`;

/** @hime5 repositories.github-app.conflict */
const CONFLICT = 409;

/** @hime5 repositories.github-app.forbidden */
const FORBIDDEN = 403;

/** @hime5 repositories.github-app.git-hub-app-env */
export type GitHubAppEnv = Readonly<{
  GITHUB_APP: Readonly<Pick<D1Database, "prepare">>;
  SEAL_KEY: string;
}>;

/** @hime5 repositories.github-app.route-input */
export type RouteInput = Readonly<{ request: Request; env: AppStoreEnv }>;

/** @hime5 repositories.github-app.signed-route-input */
type SignedRouteInput = RouteInput & Readonly<{ env: JwksEnv }>;

const taggedError = Schema.TaggedError;

export class GitHubAppFailed extends taggedError<
  GitHubAppFailed,
  { readonly brand: unique symbol }
>()("GitHubAppFailed", { message: Schema.String }) {}

/** @hime5 repositories.github-app.stored-app */
const StoredApp = Schema.Struct({ id: Schema.Finite, slug: Schema.String, pem: Schema.String });

/** @hime5 repositories.github-app.stored-app-json */
const StoredAppJson = Schema.fromJsonString(StoredApp);

/** @hime5 repositories.github-app.unknown-json */
const UnknownJson = Schema.fromJsonString(Schema.Unknown);

/** @hime5 repositories.github-app.conversion */
const Conversion = Schema.Struct({
  id: Schema.Finite,
  slug: Schema.String,
  pem: Schema.String,
  owner: Schema.Struct({ id: Schema.Finite }),
});

/** @hime5 repositories.github-app.import-body */
const ImportBody = Schema.Struct({ id: Schema.Finite, pem: Schema.String });

/** @hime5 repositories.github-app.authenticated-app */
const AuthenticatedApp = Schema.Struct({
  slug: Schema.String,
  owner: Schema.Struct({ id: Schema.Finite }),
});

const failed = (error: unknown): GitHubAppFailed =>
  GitHubAppFailed.make({ message: String(error) });

const decodeStored = (json: string): Effect.Effect<typeof StoredApp.Type, GitHubAppFailed> =>
  Schema.decodeEffect(StoredAppJson)(json).pipe(
    Effect.mapError(() => GitHubAppFailed.make({ message: "the stored GitHub App is malformed" })),
  );

export const readApp = (
  env: AppStoreEnv,
): Effect.Effect<Option.Option<typeof StoredApp.Type>, GitHubAppFailed> =>
  readSealed({ env, name: APP_KEY }).pipe(
    Effect.mapError(failed),
    Effect.flatMap(
      Option.match({
        onNone: () => Effect.succeedNone,
        onSome: (json) => decodeStored(json).pipe(Effect.asSome),
      }),
    ),
  );

const appJwt = (env: AppStoreEnv): Effect.Effect<string, GitHubAppFailed> =>
  readApp(env).pipe(
    Effect.flatMap(
      Option.match({
        onNone: () => Effect.fail(GitHubAppFailed.make({ message: "GitHub App is not set up" })),
        onSome: (app) =>
          toPkcs8(app.pem).pipe(
            Effect.mapError(failed),
            Effect.flatMap((privateKey) =>
              Effect.tryPromise({
                try: () => githubAppJwt({ id: app.id, privateKey }),
                catch: failed,
              }),
            ),
          ),
      }),
    ),
    Effect.map(({ token }) => token),
  );

export const gitHubAppCredentials = (env: AppStoreEnv): Layer.Layer<Credentials> =>
  Layer.succeed(
    Credentials,
    appJwt(env).pipe(
      Effect.map((token) => ({
        token: Redacted.make(token),
        apiBaseUrl: DEFAULT_API_BASE_URL,
        userAgent: GITHUB_APP_NAME,
      })),
      Effect.orDie,
    ),
  );

const escapeAttribute = (value: string): string =>
  pipe(
    value,
    Str.replaceAll("&", "&amp;"),
    Str.replaceAll("'", "&#39;"),
    Str.replaceAll("<", "&lt;"),
  );

const page = (body: string): Response =>
  new Response(`<!doctype html><meta charset="utf-8"><title>${GITHUB_APP_NAME}</title>${body}`, {
    headers: { "content-type": "text/html; charset=utf-8" },
  });

const installPage = (): Response => page(`<a href="${INSTALL_URL}">Install ${GITHUB_APP_NAME}</a>`);

const setupPage = (origin: string): Effect.Effect<Response, GitHubAppFailed> =>
  Schema.encodeEffect(UnknownJson)({
    name: GITHUB_APP_NAME,
    url: HOMEPAGE,
    public: false,
    redirect_url: `${origin}${FINISH_PATH}`,
    hook_attributes: { url: `${origin}${SETUP_PATH}`, active: false },
    default_permissions: GITHUB_APP_PERMISSIONS,
    default_events: [],
  }).pipe(
    Effect.mapBoth({
      onSuccess: (manifest) =>
        page(
          `<form method="post" action="https://github.com/settings/apps/new"><input type="hidden" name="manifest" value='${escapeAttribute(manifest)}'><button>Create ${GITHUB_APP_NAME}</button></form>`,
        ),
      onFailure: failed,
    }),
  );

const setup = ({ request, env }: RouteInput): Effect.Effect<Response, GitHubAppFailed> =>
  readApp(env).pipe(
    Effect.flatMap(
      Option.match({
        onNone: () => setupPage(new URL(request.url).origin),
        onSome: () => Effect.succeed(installPage()),
      }),
    ),
  );

const convert = (code: string): Effect.Effect<typeof Conversion.Type, GitHubAppFailed> =>
  Effect.tryPromise({
    try: () => new Octokit({ userAgent: GITHUB_APP_NAME }).rest.apps.createFromManifest({ code }),
    catch: failed,
  }).pipe(
    Effect.flatMap(({ data }) =>
      Schema.decodeUnknownEffect(Conversion)(data).pipe(Effect.mapError(failed)),
    ),
  );

const isOwnedApp = (app: typeof Conversion.Type): boolean =>
  String(app.owner.id) === OWNER_ID && app.slug === GITHUB_APP_NAME;

const logCreated = (appId: number): Effect.Effect<void> =>
  Effect.logInfo("github_app.created").pipe(Effect.annotateLogs({ appId }));

const storeApp = (
  env: AppStoreEnv,
  app: typeof Conversion.Type,
): Effect.Effect<Response, GitHubAppFailed> =>
  Schema.encodeEffect(StoredAppJson)({ id: app.id, slug: app.slug, pem: app.pem }).pipe(
    Effect.flatMap((plaintext) => writeSealed({ env, name: APP_KEY, plaintext })),
    Effect.mapError(failed),
    Effect.andThen(logCreated(app.id)),
    Effect.as(installPage()),
  );

const register = (
  input: RouteInput,
  app: typeof Conversion.Type,
): Effect.Effect<Response, GitHubAppFailed> => {
  if (isOwnedApp(app)) {
    return storeApp(input.env, app);
  }
  return Effect.logWarning("github_app.rejected").pipe(
    Effect.annotateLogs({ ownerId: app.owner.id, slug: app.slug }),
    Effect.as(new Response("", { status: FORBIDDEN })),
  );
};

const finishSetup = (input: RouteInput): Effect.Effect<Response, GitHubAppFailed> =>
  readApp(input.env).pipe(
    Effect.flatMap(
      Option.match({
        onSome: () => Effect.succeed(new Response("", { status: CONFLICT })),
        onNone: () =>
          convert(new URL(input.request.url).searchParams.get("code") ?? "").pipe(
            Effect.flatMap((app) => register(input, app)),
          ),
      }),
    ),
  );

const authenticate = (
  body: typeof ImportBody.Type,
): Effect.Effect<typeof Conversion.Type, GitHubAppFailed> =>
  toPkcs8(body.pem).pipe(
    Effect.flatMap((privateKey) =>
      Effect.tryPromise({ try: () => githubAppJwt({ id: body.id, privateKey }), catch: failed }),
    ),
    Effect.flatMap(({ token }) =>
      Effect.tryPromise({
        try: () =>
          new Octokit({ auth: token, userAgent: GITHUB_APP_NAME }).rest.apps.getAuthenticated(),
        catch: failed,
      }),
    ),
    Effect.flatMap(({ data }) => Schema.decodeUnknownEffect(AuthenticatedApp)(data)),
    Effect.mapBoth({ onSuccess: (app) => ({ ...app, ...body }), onFailure: failed }),
  );

const malformedImport = (): GitHubAppFailed =>
  GitHubAppFailed.make({ message: "the import body is not a JSON object with id and pem" });

const importBody = (request: Request): Effect.Effect<typeof ImportBody.Type, GitHubAppFailed> =>
  Effect.tryPromise({ try: () => request.json(), catch: malformedImport }).pipe(
    Effect.flatMap((body) =>
      Schema.decodeUnknownEffect(ImportBody)(body).pipe(Effect.mapError(malformedImport)),
    ),
  );

const importApp = (input: SignedRouteInput): Effect.Effect<Response, GitHubAppFailed> =>
  verify(input).pipe(
    Effect.mapError(failed),
    Effect.andThen(importBody(input.request)),
    Effect.flatMap(authenticate),
    Effect.flatMap((app) => register(input, app)),
  );

/** @hime5 repositories.github-app.handlers */
const HANDLERS: Readonly<
  Record<string, (input: SignedRouteInput) => Effect.Effect<Response, GitHubAppFailed>>
> = {
  [`GET ${SETUP_PATH}`]: setup,
  [`GET ${FINISH_PATH}`]: finishSetup,
  [`POST ${IMPORT_PATH}`]: importApp,
};

export const route = (
  input: RouteInput & Readonly<{ env: JwksEnv }>,
): Option.Option<Effect.Effect<Response, GitHubAppFailed>> =>
  pipe(
    Option.fromNullishOr(
      HANDLERS[`${input.request.method} ${new URL(input.request.url).pathname}`],
    ),
    Option.map((handle) => handle(input)),
  );
