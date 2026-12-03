import { Effect, Option } from "effect";
import type { DefaultBodyType, StrictRequest } from "msw";
import { http } from "msw/http";
import { setupServer } from "msw/node";

import type { MemoryStore } from "#/shared/lib/app-store.test.support.ts";

import { accessOAuthRoute } from "./access-oauth-login.ts";

const TEAM = "https://masseater.cloudflareaccess.com";
/** @internal */
export const SITE = "personal.masseater.dev";
/** @internal */
export const BROKER = "https://credentials.masseater.dev";
/** @internal */
export const CODE = "issued-code";
/** @internal */
export const CREATED = 201;
/** @internal */
export const NOT_FOUND = 404;
/** @internal */
export const OK = 200;
/** @internal */
export const FOUND = 302;
/** @internal */
export const BAD_REQUEST = 400;

/** @internal */
export const json = (body: unknown, status = OK): Response =>
  Response.json(body, { status, headers: { "cache-control": "no-store" } });

const SERVER_METADATA = {
  issuer: TEAM,
  authorization_endpoint: `${TEAM}/cdn-cgi/access/oauth/authorization`,
  token_endpoint: `${TEAM}/cdn-cgi/access/oauth/token`,
  registration_endpoint: `${TEAM}/cdn-cgi/access/oauth/registration`,
  code_challenge_methods_supported: ["S256"],
};

const ROUTES: Readonly<Record<string, () => Response>> = {
  [`GET https://${SITE}/.well-known/oauth-protected-resource`]: () =>
    json({ resource: `https://${SITE}`, authorization_servers: [TEAM] }),
  [`GET ${TEAM}/.well-known/oauth-authorization-server`]: () => json(SERVER_METADATA),
  [`POST ${TEAM}/cdn-cgi/access/oauth/registration`]: () =>
    json({ client_id: "broker-client", token_endpoint_auth_method: "none" }, CREATED),
  [`POST ${TEAM}/cdn-cgi/access/oauth/token`]: () =>
    json({
      access_token: "issued-access",
      token_type: "bearer",
      expires_in: 900,
      refresh_token: "issued-refresh",
    }),
};

/** @internal */
export const fakeAccess = (request: Request): Promise<Response> => {
  const url = new URL(request.url);
  const answer = Option.fromNullishOr(ROUTES[`${request.method} ${url.origin}${url.pathname}`]);
  return Promise.resolve(
    Option.match(answer, {
      onNone: () => new Response("", { status: NOT_FOUND }),
      onSome: (respond) => respond(),
    }),
  );
};

const EMPTY = 0;

const workerRequestOf = (request: StrictRequest<DefaultBodyType>, body: ArrayBuffer): Request =>
  new Request(request.url, {
    method: request.method,
    headers: [...request.headers],
    body: Option.getOrNull(Option.liftPredicate(body, (bytes) => bytes.byteLength > EMPTY)),
  });

const answering =
  (answer: (request: Request) => Promise<Response>) =>
  ({ request }: Readonly<{ request: StrictRequest<DefaultBodyType> }>): Promise<Response> =>
    Effect.runPromise(
      Effect.promise(() => request.arrayBuffer()).pipe(
        Effect.map((body) => workerRequestOf(request, body)),
        Effect.flatMap((worker) => Effect.promise(() => answer(worker))),
      ),
    );

/** @internal */
export const network = setupServer();

/** @internal */
export const answeredBy = (answer: (request: Request) => Promise<Response>): void => {
  network.use(http.all("*", answering(answer)));
};

/** @internal */
export type Env = MemoryStore["env"];

/** @internal */
export const route = (env: Env, url: string): Effect.Effect<Response> =>
  Option.getOrElse(accessOAuthRoute({ request: new Request(url), env }), () =>
    Effect.succeed(new Response("", { status: NOT_FOUND })),
  );

/** @internal */
export const stateOf = (response: Response): string =>
  new URL(response.headers.get("location") ?? BROKER).searchParams.get("state") ?? "";
