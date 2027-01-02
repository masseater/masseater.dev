import { expect, it } from "@effect/vitest";
import { Array as Arr, Effect, Number as Num, Option, String as Str, pipe } from "effect";
import { TestClock } from "effect/testing";

import { TRAIT_STEP_CHARACTERS } from "#/config/index.ts";
import { insertRecord } from "#/life-record/index.server.ts";
import { withDefaults } from "#/life-record/index.ts";
import { writeMemory } from "#/manage-memory/index.server.ts";
import { embedTexts, profileTraits } from "#/trait/index.server.ts";
import type { AnalysisRequestValue, AnalysisResultValue } from "#/trait/index.ts";
import { TraitAnalyst } from "#/trait/index.ts";

import type { StepOutcome, StepFailure } from "./trait-build.server.ts";
import { buildStep } from "./trait-build.server.ts";

type StepServices = Exclude<Effect.Services<typeof buildStep>, TraitAnalyst>;

const { resetDatabase, providedWithVectors: provided, sql, transcripts } = watashi;

/** @hime5 watashi-mcp.trait-sources.test.respond */
type Respond = (request: AnalysisRequestValue) => AnalysisResultValue["observations"];

/** @hime5 watashi-mcp.trait-sources.test.settled */
const SETTLED = "2 minutes";

/** @hime5 watashi-mcp.trait-sources.test.settle */
const settle = TestClock.adjust(SETTLED);

/** @hime5 watashi-mcp.trait-sources.test.requests */
const requests: AnalysisRequestValue[] = [];

const step = (respond: Respond): Effect.Effect<StepOutcome, StepFailure, StepServices> =>
  buildStep.pipe(
    Effect.provideService(
      TraitAnalyst,
      TraitAnalyst.of({
        analyze: (request) =>
          Effect.sync(() => {
            requests.push(request);
            return { observations: respond(request) };
          }),
      }),
    ),
  );

const drain = Effect.fn(function* drain(
  respond: Respond,
): Effect.fn.Return<readonly StepOutcome[], StepFailure, StepServices> {
  yield* settle;
  const outcomes: StepOutcome[] = [];
  let outcome = yield* step(respond);
  while (outcome.status === "progressed") {
    outcomes.push(outcome);
    outcome = yield* step(respond);
  }
  return outcomes;
});

/** @hime5 watashi-mcp.trait-sources.test.no-requests */
const NO_REQUESTS = 0;

/** @hime5 watashi-mcp.trait-sources.test.forget-requests */
const forgetRequests = Effect.sync(() => {
  requests.splice(NO_REQUESTS);
});

const nothing: Respond = () => [];

const requestAt = (index: number): Option.Option<AnalysisRequestValue> => Arr.get(requests, index);

const sourcesOf = (outcomes: readonly StepOutcome[]): readonly number[] =>
  pipe(
    outcomes,
    Arr.flatMap((outcome) => {
      if (outcome.status === "progressed") {
        return [outcome.sources];
      }
      return [];
    }),
  );

/** @hime5 watashi-mcp.trait-sources.test.opening-request-index */
const OPENING_REQUEST_INDEX = 0;

/** @hime5 watashi-mcp.trait-sources.test.writer */
const writer = { actor: "test" };

/** @hime5 watashi-mcp.trait-sources.test.at */
const AT = "2026-11-09T15:19:34.000Z";

/** @hime5 watashi-mcp.trait-sources.test.transcript-key */
const TRANSCRIPT_KEY = "claude-code/s1/main/0.jsonl.gz";

/** @hime5 watashi-mcp.trait-sources.test.sources-per-step */
const SOURCES_PER_STEP = 1;

/** @hime5 watashi-mcp.trait-sources.test.halving-divisor */
const HALVING_DIVISOR = 2;

/** @hime5 watashi-mcp.trait-sources.test.steps-exceeded */
const STEPS_EXCEEDED = 2;

/** @hime5 watashi-mcp.trait-sources.test.margin */
const MARGIN = 10;

/** @hime5 watashi-mcp.trait-sources.test.past-limit */
const PAST_LIMIT = 1;

/** @hime5 watashi-mcp.trait-sources.test.many */
const MANY = 20;

/** @hime5 watashi-mcp.trait-sources.test.topic-hits */
const TOPIC_HITS = 15;

/** @hime5 watashi-mcp.trait-sources.test.nearest */
const NEAREST = 8;

/** @hime5 watashi-mcp.trait-sources.test.fresh */
const fresh = forgetRequests.pipe(Effect.andThen(resetDatabase));

const textsOf = (index: number): readonly string[] =>
  pipe(
    requestAt(index),
    Option.match({
      onNone: () => [],
      onSome: (request) =>
        pipe(
          request.sources,
          Arr.map((source) => source.text),
        ),
    }),
  );

it.effect("人生の記録の本人の事実も読む", () =>
  provided(
    Effect.gen(function* readsLifeRecords() {
      yield* fresh;
      yield* insertRecord(writer)({
        record: "profile_fact",
        source: "said",
        body: withDefaults("profile_fact")({ topic: "朝型", statement: "朝 5 時に起きる" }),
      });
      yield* insertRecord(writer)({
        record: "todo",
        source: "said",
        body: withDefaults("todo")({ title: "確定申告" }),
      });
      const outcomes = yield* drain(nothing);

      expect(outcomes).toMatchObject([{ origin: "life", sources: 1 }]);

      const found = pipe(textsOf(OPENING_REQUEST_INDEX), Arr.some(Str.includes("朝 5 時に起きる")));

      expect(found).toBe(true);
    }),
  ),
);

/** @hime5 watashi-mcp.trait-sources.test.user */
const user = `{"type":"user","cwd":"/home/user","entrypoint":"cli","gitBranch":"main","isSidechain":false,"parentUuid":null,"sessionId":"s1","userType":"external","version":"2.1.0","uuid":"u1","timestamp":"${AT}","message":{"role":"user","content":"テストは先に書いて"}}`;

/** @hime5 watashi-mcp.trait-sources.test.assistant */
const assistant = `{"type":"assistant","uuid":"a1","timestamp":"${AT}","message":{"content":"テストを足しました"}}`;

/** @hime5 watashi-mcp.trait-sources.test.insert-chunk */
const insertChunk = Effect.sync(() => {
  transcripts.set(TRANSCRIPT_KEY, `${user}\n${assistant}\n`);
}).pipe(
  Effect.andThen(
    sql(
      `INSERT INTO conversation_chunk VALUES ('claude-code', 's1', 'main', 0, 10, 0, 10, '${TRANSCRIPT_KEY}', '1970-01-01T00:00:00.000Z')`,
    ),
  ),
);

it.effect("会話からは本人の発言だけを読み、AI の発言の引用は捨てる", () =>
  provided(
    Effect.gen(function* readsOwnerUtterances() {
      yield* fresh;
      yield* insertChunk;
      const outcomes = yield* drain((request) =>
        pipe(
          request.sources,
          Arr.map((source) => ({
            action: "new" as const,
            source: source.ref,
            quote: "テストを足しました",
            kind: "workstyle" as const,
            limited: false,
            statement: "Write tests first.",
            why: "",
          })),
        ),
      );

      expect(outcomes).toMatchObject([
        { origin: "conversation", sources: 1, accepted: 0, rejected: 1 },
      ]);
      expect(
        pipe(
          requestAt(OPENING_REQUEST_INDEX),
          Option.map((request) => request.sources),
        ),
      ).toStrictEqual(
        Option.some([{ ref: "conversation:s1/u1", text: "テストは先に書いて", candidates: [] }]),
      );
    }),
  ),
);

it.effect("一度に読める量を超える源も切り捨てずにすべて読む", () =>
  provided(
    Effect.gen(function* readsEverything() {
      yield* fresh;
      const big = Str.repeat(TRAIT_STEP_CHARACTERS / HALVING_DIVISOR - MARGIN)("あ");
      const huge = Str.repeat(TRAIT_STEP_CHARACTERS + PAST_LIMIT)("い");
      yield* Effect.forEach(
        ["one", "two", "three"],
        (name) =>
          writeMemory(writer)({ project: "assistant", name, description: name, content: big }),
        { concurrency: 1 },
      );
      yield* writeMemory(writer)({
        project: "assistant",
        name: "huge",
        description: "h",
        content: huge,
      });
      const outcomes = yield* drain(nothing);

      expect(sourcesOf(outcomes)).toStrictEqual([
        SOURCES_PER_STEP,
        SOURCES_PER_STEP,
        SOURCES_PER_STEP,
        SOURCES_PER_STEP,
      ]);

      const read = Num.sumAll(
        pipe(
          requests,
          Arr.flatMap((request) => request.sources),
          Arr.map((source) => Str.length(source.text)),
        ),
      );

      expect(read).toBeGreaterThan(TRAIT_STEP_CHARACTERS * STEPS_EXCEEDED);
    }),
  ),
);

/** @hime5 watashi-mcp.trait-sources.test.topics */
const topics = Arr.makeBy(
  MANY,
  (index) => `topic-${String(index)} ${Str.repeat(index + PAST_LIMIT)("x")}`,
);

/** @hime5 watashi-mcp.trait-sources.test.learns-each */
const learnsEach = drain((request) =>
  pipe(
    request.sources,
    Arr.map((source) => ({
      action: "new" as const,
      source: source.ref,
      quote: pipe(
        topics,
        Arr.findFirst((topic) => Str.includes(topic)(source.text)),
        Option.getOrElse(() => "missing"),
      ),
      kind: "preference" as const,
      limited: false,
      statement: `Prefer ${source.ref}.`,
      why: "",
    })),
  ),
);

it.effect("LLM には近い特性だけを候補として渡し、話題で特性を絞れる", () =>
  provided(
    Effect.gen(function* passesNearestOnly() {
      yield* fresh;
      yield* Effect.forEach(
        topics,
        (content, index) =>
          writeMemory(writer)({
            project: "assistant",
            name: `t${String(index)}`,
            description: "t",
            content,
          }),
        { concurrency: 1 },
      );
      yield* learnsEach;
      yield* writeMemory(writer)({
        project: "assistant",
        name: "late",
        description: "t",
        content: "yyy",
      });
      yield* drain(nothing);
      const last = pipe(
        Arr.last(requests),
        Option.map((request) => request.traits.length),
      );

      expect(last).toStrictEqual(Option.some(NEAREST));

      const topic = yield* embedTexts(["xxxxxxxxxxxx"]).pipe(Effect.map(Arr.head));
      const narrowed = yield* profileTraits({ scope: Option.none(), topic });

      expect(narrowed).toHaveProperty(["preference", "length"], TOPIC_HITS);
    }),
  ),
);
