import { accessVerifierOf, verifyAccess } from "@masseater.dev/mcp-tool-call";
import { run as runTraced } from "@r_masseater/masseater-utils/workers-tracing/effect";
import type { Run } from "@r_masseater/masseater-utils/workers-tracing/effect";
import { Effect, Equal, Option, String as Str, pipe } from "effect";

import { FORBIDDEN, UNAUTHORIZED, storageFailed, withStatus } from "#/shared/api/index.ts";
import type { Database } from "#/shared/db/index.server.ts";
import type { ApiToken, TokenScope } from "#/shared/db/index.ts";

import { activeTokenByHash } from "./api-token-store.server.ts";
import { hashApiToken, isApiToken } from "./api-token.ts";

export type AccessBindings = Readonly<{ ACCESS_TEAM_DOMAIN: string; ACCESS_AUDIENCE: string }>;

export type Principal = Readonly<{ via: "oauth" | "token" }>;

export type Serve = (request: Request) => Promise<Response>;

export type Guard = (handle: Serve) => Serve;

export type Gate<Services> = Readonly<{ guard: Guard; run: Run<Services> }>;

export type Handler<Services> = (
  request: Request,
  principal: Principal,
) => Effect.Effect<Response, never, Services>;

export type Guarded<Services> = Readonly<{
  request: Request;
  scope: TokenScope;
  handle: Handler<Services>;
}>;

const BEARER_PREFIX = "Bearer ";

const bearerOf = (request: Request): Option.Option<string> =>
  pipe(
    Option.fromNullishOr(request.headers.get("authorization")),
    Option.filter(Str.startsWith(BEARER_PREFIX)),
    Option.map(Str.slice(BEARER_PREFIX.length)),
  );

export const asOwner =
  <Services>({ guard, run }: Gate<Services>) =>
  (handle: Handler<Services>): Serve =>
    guard((authorized) => run(handle(authorized, { via: "oauth" })));

const forbidden = (): Response => withStatus(FORBIDDEN)({ error: "insufficient scope" });

const invalidToken = (): Response => withStatus(UNAUTHORIZED)({ error: "invalid token" });

export const ownerGuard = (bindings: AccessBindings): Guard => {
  const verifier = accessVerifierOf(bindings.ACCESS_TEAM_DOMAIN, bindings.ACCESS_AUDIENCE);
  return (handle) => (request) =>
    verifyAccess(request, verifier).pipe(
      Effect.matchEffect({
        onFailure: () => Effect.succeed(invalidToken()),
        onSuccess: () => Effect.promise(() => handle(request)),
      }),
      runTraced,
    );
};

const withScope =
  <Services>({ request, scope, handle }: Guarded<Services>) =>
  (token: ApiToken): Effect.Effect<Response, never, Services> =>
    Option.match(Option.liftPredicate(token.scope, Equal.equals(scope)), {
      onNone: () => Effect.succeed(forbidden()),
      onSome: () => handle(request, { via: "token" }),
    });

const authorizeToken = <Services>(
  guarded: Guarded<Services>,
): ((found: Option.Option<ApiToken>) => Effect.Effect<Response, never, Services>) =>
  Option.match({
    onNone: () => Effect.succeed(invalidToken()),
    onSome: withScope(guarded),
  });

const verified =
  <Services>(guarded: Guarded<Services>) =>
  (token: string): Effect.Effect<Response, never, Database | Services> =>
    hashApiToken(token).pipe(
      Effect.flatMap(activeTokenByHash),
      Effect.flatMap(authorizeToken(guarded)),
      Effect.orElseSucceed(storageFailed),
    );

export const apiTokenOf = (request: Request): Option.Option<string> =>
  Option.filter(bearerOf(request), isApiToken);

export const asTokenHolder =
  <Services>(gate: Gate<Database | Services>) =>
  (guarded: Guarded<Services>) =>
  (token: string): Promise<Response> =>
    gate.run(verified(guarded)(token));

export const asOwnerOrTokenHolder =
  <Services>(gate: Gate<Database | Services>) =>
  (guarded: Guarded<Services>): Promise<Response> =>
    Option.match(apiTokenOf(guarded.request), {
      onNone: () => asOwner(gate)(guarded.handle)(guarded.request),
      onSome: asTokenHolder(gate)(guarded),
    });
