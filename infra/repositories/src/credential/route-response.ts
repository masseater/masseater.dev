import { Effect, Option, pipe } from "effect";

import type { VerifyError } from "./github-oidc.ts";

/** @hime5 repositories.route-response.unauthorized */
const UNAUTHORIZED = 401;

/** @hime5 repositories.route-response.bad-gateway */
const BAD_GATEWAY = 502;

export const answeredAs =
  (route: string) =>
  <Requirements>(
    handled: Effect.Effect<Response, VerifyError, Requirements>,
  ): Effect.Effect<Response, never, Requirements> =>
    handled.pipe(
      Effect.catchTag("Rejected", (rejected) =>
        Effect.logWarning(`${route}.unauthorized`).pipe(
          Effect.annotateLogs({ reason: rejected.reason }),
          Effect.as(new Response("", { status: UNAUTHORIZED })),
        ),
      ),
      Effect.catchCause((cause) =>
        Effect.logError(`${route}.failed`, cause).pipe(
          Effect.as(new Response("", { status: BAD_GATEWAY })),
        ),
      ),
    );

/** @hime5 repositories.route-response.post-route */
export type PostRoute = Readonly<{
  request: Request;
  path: string;
  name: string;
  handle: () => Effect.Effect<Response, VerifyError>;
}>;

export const postRoute = ({
  request,
  path,
  name,
  handle,
}: PostRoute): Option.Option<Effect.Effect<Response>> =>
  pipe(
    Option.liftPredicate(
      request,
      (candidate) => candidate.method === "POST" && new URL(candidate.url).pathname === path,
    ),
    Option.map(() => answeredAs(name)(handle())),
  );
