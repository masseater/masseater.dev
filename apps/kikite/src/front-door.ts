import type { D1Database } from "@cloudflare/workers-types";
import { JAPAN_GENERATION, JAPAN_OBJECT } from "@masseater.dev/cloudflare-account/japan";
import { withDrizzleD1 } from "@masseater.dev/plover/d1";
import {
  writesFromAnotherSite,
  writesWithoutJson,
} from "@r_masseater/workers-otel/security-headers/request";
import { browserSpans } from "@r_masseater/workers-otel/workers-tracing/browser-spans";
import { Effect, Option } from "effect";

import { CORRECTION_PATH, QUESTION_PATH, RESEARCH_PATH, SUMMARY_PATH } from "#/api/index.ts";
import { TELEMETRY_SERVICE, TRACES_PATH } from "#/config/index.ts";
import { SessionsDb, researched, isSessionsPath, sessionRoutes } from "#/session/index.ts";

/** @hime5 kikite.front-door.interviewer */
export type Interviewer = Readonly<{ fetch: (request: Request) => Effect.Effect<Response> }>;

/** @hime5 kikite.front-door.front-door-bindings */
export type FrontDoorBindings = Readonly<{
  SESSIONS: D1Database;
  INTERVIEWER: Readonly<{
    getByName: (name: string, options: typeof JAPAN_OBJECT) => Interviewer;
  }>;
}>;

/** @hime5 kikite.front-door.forbidden */
const FORBIDDEN = 403;

/** @hime5 kikite.front-door.not-found */
const NOT_FOUND = 404;

/** @hime5 kikite.front-door.unsupported-media-type */
const UNSUPPORTED_MEDIA_TYPE = 415;

const receiveSpans = browserSpans({ service: TELEMETRY_SERVICE });

/** @hime5 kikite.front-door.interviewer-paths */
const INTERVIEWER_PATHS: ReadonlySet<string> = new Set([
  SUMMARY_PATH,
  QUESTION_PATH,
  RESEARCH_PATH,
  CORRECTION_PATH,
]);

const refused = (status: number): Effect.Effect<Response> =>
  Effect.sync(() => new Response("", { status }));

const reachesInterviewer = (request: Request, pathname: string): boolean =>
  request.method === "POST" && INTERVIEWER_PATHS.has(pathname);

const refusal = (request: Request, pathname: string): Option.Option<number> => {
  if (writesFromAnotherSite(request)) {
    return Option.some(FORBIDDEN);
  }
  if (pathname === TRACES_PATH) {
    return Option.none();
  }
  if (writesWithoutJson(request)) {
    return Option.some(UNSUPPORTED_MEDIA_TYPE);
  }
  if (isSessionsPath(pathname) || reachesInterviewer(request, pathname)) {
    return Option.none();
  }
  return Option.some(NOT_FOUND);
};

const withSessions =
  (sessions: D1Database) =>
  (effect: Effect.Effect<Response, never, SessionsDb>): Effect.Effect<Response> =>
    effect.pipe(withDrizzleD1(SessionsDb, sessions, {}));

const admitted = (
  request: Request,
  pathname: string,
  bindings: FrontDoorBindings,
): Effect.Effect<Response> => {
  if (pathname === TRACES_PATH) {
    return Effect.promise(() => receiveSpans(request));
  }
  if (isSessionsPath(pathname)) {
    return withSessions(bindings.SESSIONS)(sessionRoutes(request));
  }
  const interviewer = bindings.INTERVIEWER.getByName(
    `interviewer${JAPAN_GENERATION}`,
    JAPAN_OBJECT,
  );
  if (pathname === RESEARCH_PATH) {
    return withSessions(bindings.SESSIONS)(researched(interviewer.fetch)(request));
  }
  return interviewer.fetch(request);
};

export const frontDoor =
  (bindings: FrontDoorBindings) =>
  (request: Request): Effect.Effect<Response> => {
    const { pathname } = new URL(request.url);
    return Option.match(refusal(request, pathname), {
      onSome: refused,
      onNone: () => admitted(request, pathname, bindings),
    });
  };
