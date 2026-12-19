import { describe, expect, it } from "@effect/vitest";
import { makeD1 } from "@masseater.dev/d1-test";
import { withDrizzleD1 } from "@masseater.dev/plover/d1";
import { Effect, MutableRef, Option, Schema } from "effect";
import { beforeEach } from "vite-plus/test";

import { ResearchAsk, ResearchRequest, SessionRecord } from "#/api/index.ts";
import type { RecordedSession } from "#/api/index.ts";

import { researched } from "./research-memory.ts";
import { sessionRoutes } from "./session-routes.ts";
import { SessionsDb } from "./session-store.ts";

/** @hime5 kikite.research-memory.test.test-d1 */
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

/** @hime5 kikite.research-memory.test.origin */
const ORIGIN = "https://kikite.test";

/** @hime5 kikite.research-memory.test.id */
const ID = "0b6f7c1e-2f3a-4d5b-8c9d-0e1f2a3b4c5d";

/** @hime5 kikite.research-memory.test.started */
const STARTED = 1000;

/** @hime5 kikite.research-memory.test.ok */
const OK = 200;

/** @hime5 kikite.research-memory.test.bad-request */
const BAD_REQUEST = 400;

/** @hime5 kikite.research-memory.test.past */
const PAST: RecordedSession = {
  startedAt: STARTED,
  entries: [],
  progress: [],
  withdrawn: 0,
  summary: Option.some({
    theme: "3D 酔い",
    points: ["VR で酔う", "エルデンリングで酔う"],
    open: [],
    next: [],
  }),
};

/** @hime5 kikite.research-memory.test.ask */
const ASK = {
  summary: { theme: "メモの置き場", points: ["散らかる"], open: [], next: [] },
  recent: "本人: メモが散らかっている",
  known: [],
};

const encodeRecord = Schema.encodeEffect(Schema.fromJsonString(SessionRecord));
const encodeAsk = Schema.encodeEffect(Schema.fromJsonString(ResearchAsk));
const decodeForwarded = Schema.decodeUnknownEffect(Schema.fromJsonString(ResearchRequest));

/** @hime5 kikite.research-memory.test.forwarded */
const forwarded = MutableRef.make(Option.none<Request>());

const forward = (next: Request): Effect.Effect<Response> =>
  Effect.sync(() => {
    MutableRef.set(forwarded, Option.some(next));
    return Response.json({ leads: [] });
  });

/** @hime5 kikite.research-memory.test.forwarded-text */
const forwardedText = Effect.suspend(() => forwarded.pipe(MutableRef.get, Effect.fromOption)).pipe(
  Effect.flatMap((next) => Effect.promise(() => next.text())),
);

const researchRequest = (body: string): Request =>
  new Request(`${ORIGIN}/api/research`, { method: "POST", body });

const sessionRequest = (body: string): Request =>
  new Request(`${ORIGIN}/api/sessions/${ID}`, { method: "PUT", body });

const ask = (body: string): Effect.Effect<Response> =>
  withSessions(researched(forward)(researchRequest(body)));

beforeEach(() => Effect.runPromise(resetDatabase));

describe("research memory", () => {
  it.effect("hands the researcher what past sessions were about", () =>
    Effect.gen(function* test() {
      const body = yield* encodeRecord(PAST);
      yield* withSessions(sessionRoutes(sessionRequest(body)));
      const question = yield* encodeAsk(ASK);
      const response = yield* ask(question);

      expect(response.status).toBe(OK);

      const text = yield* forwardedText;
      const sent = yield* decodeForwarded(text);

      expect(sent.memory).toStrictEqual(["3D 酔い: VR で酔う、エルデンリングで酔う"]);
    }),
  );

  it.effect("refuses a body that is not a research request", () =>
    Effect.gen(function* test() {
      const response = yield* ask('{"recent":1}');

      expect(response.status).toBe(BAD_REQUEST);
    }),
  );
});
