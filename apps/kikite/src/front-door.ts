import { JAPAN_GENERATION, JAPAN_OBJECT } from "@masseater.dev/cloudflare-account/japan";
import { withDrizzleD1 } from "@masseater.dev/plover/d1";
import {
  writesFromAnotherSite,
  writesWithoutJson,
} from "@r_masseater/workers-otel/security-headers/request";
import { browserSpans } from "@r_masseater/workers-otel/workers-tracing/browser-spans";
import { runner } from "@r_masseater/workers-otel/workers-tracing/effect";
import { Logger, Option } from "effect";
import type { Effect } from "effect";

import { CORRECTION_PATH, QUESTION_PATH, RESEARCH_PATH, SUMMARY_PATH } from "#/api/index.ts";
import { TELEMETRY_SERVICE, TRACES_PATH } from "#/config/index.ts";
import { SessionsDb, researched, isSessionsPath, sessionRoutes } from "#/session/index.ts";
import type { SessionsBinding } from "#/session/index.ts";

/** @hime5 kikite.front-door.interviewer */
export type Interviewer = Readonly<{ fetch: (request: Request) => Promise<Response> }>;

/** @hime5 kikite.front-door.front-door-bindings */
export type FrontDoorBindings = Readonly<{
  SESSIONS: SessionsBinding;
  INTERVIEWER: Readonly<{
    getByName: (name: string, options: typeof JAPAN_OBJECT) => Interviewer;
  }>;
}>;

/** @hime5 kikite.front-door.logger */
const logger = Logger.layer([Logger.withLeveledConsole(Logger.formatStructured)]);
const runLogged = runner(logger);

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

const refused = (status: number): Promise<Response> =>
  Promise.resolve(new Response("", { status }));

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
  (sessions: SessionsBinding) =>
  (effect: Effect.Effect<Response, never, SessionsDb>): Promise<Response> =>
    runLogged(effect.pipe(withDrizzleD1(SessionsDb, sessions, {})));

const admitted = (
  request: Request,
  pathname: string,
  bindings: FrontDoorBindings,
): Promise<Response> => {
  if (pathname === TRACES_PATH) {
    return receiveSpans(request);
  }
  if (isSessionsPath(pathname)) {
    return withSessions(bindings.SESSIONS)(sessionRoutes(request));
  }
  const interviewer = bindings.INTERVIEWER.getByName(
    `interviewer${JAPAN_GENERATION}`,
    JAPAN_OBJECT,
  );
  if (pathname === RESEARCH_PATH) {
    return withSessions(bindings.SESSIONS)(researched((next) => interviewer.fetch(next))(request));
  }
  return interviewer.fetch(request);
};

export const frontDoor =
  (bindings: FrontDoorBindings) =>
  (request: Request): Promise<Response> => {
    const { pathname } = new URL(request.url);
    return Option.match(refusal(request, pathname), {
      onSome: refused,
      onNone: () => admitted(request, pathname, bindings),
    });
  };
