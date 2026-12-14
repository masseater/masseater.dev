import { describe, expect, it } from "@effect/vitest";
import { makeD1 } from "@masseater.dev/d1-test";
import { withDrizzleD1 } from "@masseater.dev/plover/d1";
import { Array as Arr, Effect, Option, Schema, pipe } from "effect";
import { beforeEach } from "vite-plus/test";

import { SessionListing, SessionRecord } from "#/api/index.ts";
import type { RecordedSession } from "#/api/index.ts";

import { sessionRoutes } from "./session-routes.ts";
import { SessionsDb } from "./session-store.ts";

/** @hime5 kikite.session-routes.test.test-d1 */
const testD1 = makeD1({
  migrations: new URL("../../migrations/", import.meta.url).href,
  tables: ["sessions"],
});

const { resetDatabase } = testD1;

const withSessions = <Success, Failure>(
  effect: Effect.Effect<Success, Failure, SessionsDb>,
): Effect.Effect<Success, Failure> =>
  testD1.database.pipe(
    Effect.flatMap((database) => effect.pipe(withDrizzleD1(SessionsDb, database, {}))),
  );

/** @hime5 kikite.session-routes.test.origin */
const ORIGIN = "https://kikite.test";

/** @hime5 kikite.session-routes.test.id */
const ID = "0b6f7c1e-2f3a-4d5b-8c9d-0e1f2a3b4c5d";

/** @hime5 kikite.session-routes.test.ok */
const OK = 200;

/** @hime5 kikite.session-routes.test.bad-request */
const BAD_REQUEST = 400;

/** @hime5 kikite.session-routes.test.not-found */
const NOT_FOUND = 404;

/** @hime5 kikite.session-routes.test.started */
const STARTED = 1000;

/** @hime5 kikite.session-routes.test.spoken */
const SPOKEN = 2000;

/** @hime5 kikite.session-routes.test.first */
const FIRST = 0;

/** @hime5 kikite.session-routes.test.second */
const SECOND = 1;

/** @hime5 kikite.session-routes.test.two-entries */
const TWO_ENTRIES = 2;

const encodeRecord = Schema.encodeEffect(Schema.fromJsonString(SessionRecord));
const decodeRecord = Schema.decodeUnknownEffect(Schema.fromJsonString(SessionRecord));
/** @hime5 kikite.session-routes.test.exported */
const Exported = Schema.Array(Schema.Struct({ id: Schema.String, record: SessionRecord }));
const decodeExport = Schema.decodeUnknownEffect(Schema.fromJsonString(Exported));
const decodeListing = Schema.decodeUnknownEffect(
  Schema.fromJsonString(Schema.Array(SessionListing)),
);

const recordWith = (texts: readonly string[], theme: Option.Option<string>): RecordedSession => ({
  startedAt: STARTED,
  entries: pipe(
    texts,
    Arr.map((text, index) => ({
      kind: "speech" as const,
      id: index,
      at: SPOKEN,
      text,
      by: "voice" as const,
    })),
  ),
  progress: [],
  withdrawn: 0,
  summary: pipe(
    theme,
    Option.map((current) => ({ theme: current, points: [], open: [], next: [] })),
  ),
});

const call = (path: string): Effect.Effect<Response> =>
  withSessions(sessionRoutes(new Request(`${ORIGIN}${path}`)));

const put = (id: string, body: string): Effect.Effect<Response> =>
  withSessions(sessionRoutes(new Request(`${ORIGIN}/api/sessions/${id}`, { method: "PUT", body })));

const save = (record: RecordedSession): Effect.Effect<Response, Schema.SchemaError> =>
  encodeRecord(record).pipe(Effect.flatMap((body) => put(ID, body)));

const textOf = (response: Response): Effect.Effect<string> => Effect.promise(() => response.text());

beforeEach(() => Effect.runPromise(resetDatabase));

describe("sessions", () => {
  it.effect("keeps the latest copy of a session under its id", () =>
    Effect.gen(function* test() {
      yield* save(recordWith(["最初"], Option.none()));
      const saved = yield* save(recordWith(["最初", "次"], Option.some("聞き手")));

      expect(saved.status).toBe(OK);

      const stored = yield* call(`/api/sessions/${ID}`).pipe(
        Effect.flatMap(textOf),
        Effect.flatMap(decodeRecord),
      );
      const ids = pipe(
        stored.entries,
        Arr.map(({ id }) => id),
      );

      expect(ids).toStrictEqual([FIRST, SECOND]);

      const listed = yield* call("/api/sessions").pipe(
        Effect.flatMap(textOf),
        Effect.flatMap(decodeListing),
      );
      const rows = pipe(
        listed,
        Arr.map(({ id, theme, entries }) => ({ id, theme, entries })),
      );

      expect(rows).toStrictEqual([{ id: ID, theme: "聞き手", entries: TWO_ENTRIES }]);
    }),
  );

  it.effect("refuses a body that is not a session record", () =>
    Effect.gen(function* test() {
      const refused = yield* put(ID, '{"entries":[{"kind":"chapter"}]}');

      expect(refused.status).toBe(BAD_REQUEST);
    }),
  );
});

describe("sessions, continued", () => {
  it.effect("refuses an id that is not a uuid", () =>
    Effect.gen(function* test() {
      const refused = yield* call("/api/sessions/..%2Fetc");

      expect(refused.status).toBe(BAD_REQUEST);
    }),
  );

  it.effect("answers not found for a session that was never saved", () =>
    Effect.gen(function* test() {
      const missing = yield* call(`/api/sessions/${ID}`);

      expect(missing.status).toBe(NOT_FOUND);
    }),
  );
});

describe("session export", () => {
  it.effect("exports every session with its whole record", () =>
    Effect.gen(function* test() {
      const record = recordWith(["最初", "次"], Option.some("聞き手"));
      yield* save(record);
      const exported = yield* call("/api/sessions/all").pipe(
        Effect.flatMap(textOf),
        Effect.flatMap(decodeExport),
      );

      expect(exported).toStrictEqual([{ id: ID, record }]);
    }),
  );
});
