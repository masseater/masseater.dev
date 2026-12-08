import { expect, it } from "@effect/vitest";
import { Array as Arr, Effect, Number as Num, Option, String as Str, pipe } from "effect";

import { writeMemory, watashiProfile } from "#/features/manage-memory/index.test.support.ts";
import { writeLife } from "#/features/record-life/index.test.support.ts";
import { TRAIT_STEP_CHARACTERS } from "#/shared/config/index.ts";

import {
  drain,
  forgetRequests,
  nothing,
  requestAt,
  requests,
  sourcesOf,
} from "./trait-build.test.support.ts";
import { resetDatabase, transcripts, provided, sql } from "./trait.test.support.ts";

/** @hime5 watashi-mcp.trait-sources.test.writer */
const writer = { actor: "test" };

/** @hime5 watashi-mcp.trait-sources.test.at */
const AT = "2026-11-09T15:19:34.000Z";

/** @hime5 watashi-mcp.trait-sources.test.object */
const OBJECT = "claude-code/s1/main/0.jsonl.gz";

/** @hime5 watashi-mcp.trait-sources.test.first */
const FIRST = 0;

/** @hime5 watashi-mcp.trait-sources.test.second */
const SECOND = 1;

/** @hime5 watashi-mcp.trait-sources.test.half */
const HALF = 2;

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
      yield* writeLife(writer)([
        { record: "profile_fact", source: "said", topic: "朝型", statement: "朝 5 時に起きる" },
        { record: "todo", source: "said", title: "確定申告" },
      ]);
      const outcomes = yield* drain(nothing);

      expect(outcomes).toMatchObject([{ origin: "life", sources: 1 }]);

      const found = pipe(textsOf(FIRST), Arr.some(Str.includes("朝 5 時に起きる")));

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
  transcripts.set(OBJECT, `${user}\n${assistant}\n`);
}).pipe(
  Effect.andThen(
    sql(
      `INSERT INTO conversation_chunk VALUES ('claude-code', 's1', 'main', 0, 10, 0, 10, '${OBJECT}', '1970-01-01T00:00:00.000Z')`,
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
          requestAt(FIRST),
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
      const big = Str.repeat(TRAIT_STEP_CHARACTERS / HALF - MARGIN)("あ");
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

      expect(sourcesOf(outcomes)).toStrictEqual([SECOND, SECOND, SECOND, SECOND]);

      const read = Num.sumAll(
        pipe(
          requests,
          Arr.flatMap((request) => request.sources),
          Arr.map((source) => Str.length(source.text)),
        ),
      );

      expect(read).toBeGreaterThan(TRAIT_STEP_CHARACTERS * HALF);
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

      const narrowed = yield* watashiProfile({ topic: "xxxxxxxxxxxx" });

      expect(narrowed).toHaveProperty(["traits", "preference", "length"], TOPIC_HITS);
    }),
  ),
);
