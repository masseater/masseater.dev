import { Clock, Effect, Option, Schema, String as Str, pipe } from "effect";

import { SESSIONS_PATH, SessionId, SessionListing, SessionRecord } from "#/api/index.ts";
import type { StoreFailed } from "#/session/store-failed.ts";

import { allRecords, listSessions, readSession, storeSession } from "./session-store.ts";
import type { SessionsDb } from "./session-store.ts";

/** @hime5 kikite.session-routes.handler */
type Handler = (
  request: Request,
  id: string,
) => Effect.Effect<Response, Schema.SchemaError | StoreFailed, SessionsDb>;

/** @hime5 kikite.session-routes.bad-request */
const BAD_REQUEST = 400;

/** @hime5 kikite.session-routes.not-found */
const NOT_FOUND = 404;

/** @hime5 kikite.session-routes.server-error */
const SERVER_ERROR = 500;

/** @hime5 kikite.session-routes.one */
const ONE = `${SESSIONS_PATH}/`;

/** @hime5 kikite.session-routes.all */
const ALL = `${SESSIONS_PATH}/all`;

/** @hime5 kikite.session-routes.exported-session */
const ExportedSession = Schema.Struct({ id: Schema.String, record: SessionRecord });

const decodeId = Schema.decodeUnknownEffect(SessionId);
const encodeListing = Schema.encodeEffect(Schema.fromJsonString(Schema.Array(SessionListing)));
const decodeRecord = Schema.decodeUnknownEffect(Schema.fromJsonString(SessionRecord));
const encodeExport = Schema.encodeEffect(Schema.fromJsonString(Schema.Array(ExportedSession)));

const status = (code: number, text: string): Response => new Response(text, { status: code });

const notFound = (): Effect.Effect<Response> => Effect.succeed(status(NOT_FOUND, "Not Found"));

const badRequest = (): Effect.Effect<Response> =>
  Effect.succeed(status(BAD_REQUEST, "Bad Request"));

const storeFailed = ({ message }: Readonly<{ message: string }>): Effect.Effect<Response> =>
  Effect.logError("kikite.sessionStoreFailed", { message }).pipe(
    Effect.as(status(SERVER_ERROR, "Server Error")),
  );

const json = (body: string): Response =>
  new Response(body, { headers: { "Content-Type": "application/json" } });

/** @hime5 kikite.session-routes.listed */
const listed = listSessions.pipe(Effect.flatMap(encodeListing), Effect.map(json));

/** @hime5 kikite.session-routes.exported */
const exported = allRecords.pipe(
  Effect.flatMap((items) =>
    Effect.forEach(
      items,
      ({ id, record }) => Effect.map(decodeRecord(record), (decoded) => ({ id, record: decoded })),
      { concurrency: 1 },
    ),
  ),
  Effect.flatMap(encodeExport),
  Effect.map(json),
);

const fetched: Handler = (_request, id) =>
  readSession(id).pipe(
    Effect.map(
      Option.match({
        onNone: () => status(NOT_FOUND, "Not Found"),
        onSome: json,
      }),
    ),
  );

const stored: Handler = Effect.fn("kikite.storeSession")(function* stored(request, id) {
  const text = yield* Effect.promise(() => request.text());
  const record = yield* decodeRecord(text);
  const updatedAt = yield* Clock.currentTimeMillis;
  yield* storeSession({
    id,
    startedAt: record.startedAt,
    updatedAt,
    theme: Option.match(record.summary, { onNone: () => "", onSome: ({ theme }) => theme }),
    entries: record.entries.length,
    record: text,
  });
  return Response.json({ id, updatedAt });
});

/** @hime5 kikite.session-routes.one-routes */
const ONE_ROUTES: ReadonlyMap<string, Handler> = new Map([
  ["GET", fetched],
  ["PUT", stored],
]);

const oneSession = (
  request: Request,
  raw: string,
): Effect.Effect<Response, Schema.SchemaError | StoreFailed, SessionsDb> =>
  Option.match(Option.fromUndefinedOr(ONE_ROUTES.get(request.method)), {
    onNone: notFound,
    onSome: (handler) => decodeId(raw).pipe(Effect.flatMap((id) => handler(request, id))),
  });

const idIn = (pathname: string): Option.Option<string> =>
  pipe(Option.liftPredicate(pathname, Str.startsWith(ONE)), Option.map(Str.slice(ONE.length)));

const answered = (
  request: Request,
): Effect.Effect<Response, Schema.SchemaError | StoreFailed, SessionsDb> => {
  const { pathname } = new URL(request.url);
  if (pathname === SESSIONS_PATH && request.method === "GET") {
    return listed;
  }
  if (pathname === ALL && request.method === "GET") {
    return exported;
  }
  return Option.match(idIn(pathname), {
    onNone: notFound,
    onSome: (raw) => oneSession(request, raw),
  });
};

export const sessionRoutes = (request: Request): Effect.Effect<Response, never, SessionsDb> =>
  answered(request).pipe(Effect.catchTags({ SchemaError: badRequest, StoreFailed: storeFailed }));

export const isSessionsPath = (pathname: string): boolean =>
  pathname === SESSIONS_PATH || Str.startsWith(ONE)(pathname);
