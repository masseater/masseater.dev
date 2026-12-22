import { accessVerifierOf, verifyAccess } from "@masseater.dev/mcp-tool-call";
import type { runner } from "@r_masseater/workers-otel/workers-tracing/effect";
import { Effect, Option, Predicate } from "effect";

import { UNAUTHORIZED, withStatus } from "#/api/index.ts";

type Run<Services> = ReturnType<typeof runner<Services, never>>;

/** @hime5 watashi-mcp.auth.access.access-bindings */
export type AccessBindings = Readonly<{ ACCESS_TEAM_DOMAIN: string; ACCESS_AUDIENCE: string }>;

/** @hime5 watashi-mcp.auth.access.principal */
export type Principal = Readonly<{ via: "owner" | "service" }>;

/** @hime5 watashi-mcp.auth.access.serve */
export type Serve = (request: Request) => Promise<Response>;

/** @hime5 watashi-mcp.auth.access.verify */
export type Verify = (request: Request) => Effect.Effect<Option.Option<Principal>>;

export type Gate<Services> = Readonly<{ verify: Verify; run: Run<Services> }>;

export type Handler<Services> = (
  request: Request,
  principal: Principal,
) => Effect.Effect<Response, never, Services>;

/** @hime5 watashi-mcp.access.server.owner */
const OWNER: Principal = { via: "owner" };

/** @hime5 watashi-mcp.access.server.service */
const SERVICE: Principal = { via: "service" };

const principalOf = (claims: Readonly<Record<string, unknown>>): Principal =>
  Option.liftPredicate(claims["email"], Predicate.isString).pipe(
    Option.match({ onNone: () => SERVICE, onSome: () => OWNER }),
  );

const unauthorized = (): Response => withStatus(UNAUTHORIZED)({ error: "not signed in" });

export const accessVerify = (bindings: AccessBindings): Verify => {
  const verifier = accessVerifierOf(bindings.ACCESS_TEAM_DOMAIN, bindings.ACCESS_AUDIENCE);
  return (request) =>
    verifyAccess(request, verifier).pipe(
      Effect.map((claims) => Option.some(principalOf(claims))),
      Effect.orElseSucceed(Option.none),
    );
};

export const guarded =
  <Services>({ verify, run }: Gate<Services>) =>
  (handle: Handler<Services>): Serve =>
  (request) => {
    const answer = Option.match({
      onNone: () => Effect.succeed(unauthorized()),
      onSome: (principal: Principal) => handle(request, principal),
    });
    return run(verify(request).pipe(Effect.flatMap(answer)));
  };
