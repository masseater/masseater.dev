import { expect, it } from "@effect/vitest";
import { Array as Arr, Effect, Option, Record as Rec, pipe, String as Str } from "effect";
import { TestClock } from "effect/testing";

import { writeMemory } from "#/manage-memory/index.server.ts";
import { profileTraits } from "#/trait/index.server.ts";
import type { AnalysisRequestValue, AnalysisResultValue } from "#/trait/index.ts";
import { TraitAnalyst } from "#/trait/index.ts";

import type { StepOutcome, StepFailure } from "./trait-build.server.ts";
import { buildStep } from "./trait-build.server.ts";

type StepServices = Exclude<Effect.Services<typeof buildStep>, TraitAnalyst>;

const { resetDatabase, providedWithVectors: provided } = watashi;

/** @hime5 watashi-mcp.trait-build.test.respond */
type Respond = (request: AnalysisRequestValue) => AnalysisResultValue["observations"];

/** @hime5 watashi-mcp.trait-build.test.settled */
const SETTLED = "2 minutes";

/** @hime5 watashi-mcp.trait-build.test.settle */
const settle = TestClock.adjust(SETTLED);

/** @hime5 watashi-mcp.trait-build.test.requests */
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

const drain = (
  respond: Respond,
): Effect.Effect<readonly StepOutcome[], StepFailure, StepServices> =>
  Effect.gen(function* drainSteps() {
    yield* settle;
    const outcomes: StepOutcome[] = [];
    let outcome = yield* step(respond);
    while (outcome.status === "progressed") {
      outcomes.push(outcome);
      outcome = yield* step(respond);
    }
    return outcomes;
  });

/** @hime5 watashi-mcp.trait-build.test.no-requests */
const NO_REQUESTS = 0;

/** @hime5 watashi-mcp.trait-build.test.forget-requests */
const forgetRequests = Effect.sync(() => {
  requests.splice(NO_REQUESTS);
});

const nothing: Respond = () => [];

const sourceWith =
  (words: string) =>
  (request: AnalysisRequestValue): string =>
    pipe(
      request.sources,
      Arr.findFirst((source) => Str.includes(words)(source.text)),
      Option.match({ onNone: () => "missing", onSome: (source) => source.ref }),
    );

/** @hime5 watashi-mcp.trait-build.test.writer */
const writer = { actor: "test" };

/** @hime5 watashi-mcp.trait-build.test.editor */
const EDITOR = "毎日 Neovim で書いている。VS Code は重いので使わない";

/** @hime5 watashi-mcp.trait-build.test.lint */
const LINT = "lint の抑止コメントで検査を通してはいけない";

/** @hime5 watashi-mcp.trait-build.test.once */
const ONCE = 1;

/** @hime5 watashi-mcp.trait-build.test.everything */
const everything = { scope: Option.none(), topic: Option.none() };

const learnsBoth: Respond = (request) => [
  {
    action: "new",
    source: sourceWith("Neovim")(request),
    quote: "毎日 Neovim で書いている",
    kind: "stack",
    limited: false,
    statement: "Use Neovim as the editor.",
    why: "",
  },
  {
    action: "new",
    source: sourceWith("抑止")(request),
    quote: LINT,
    kind: "rule",
    limited: true,
    statement: "Never pass lint by suppressing it.",
    why: "Checks must not become a formality.",
  },
];

/** @hime5 watashi-mcp.trait-build.test.set-up */
const setUp = forgetRequests.pipe(
  Effect.andThen(resetDatabase),
  Effect.andThen(
    writeMemory(writer)({
      project: "assistant",
      name: "editor",
      description: "エディタ",
      content: EDITOR,
    }),
  ),
  Effect.andThen(
    writeMemory(writer)({ project: "repo-a", name: "lint", description: "lint", content: LINT }),
  ),
);

/** @hime5 watashi-mcp.trait-build.test.learned */
const learned = setUp.pipe(Effect.andThen(drain(learnsBoth)));

it.effect("作業メモから特性を作り、種類ごとにまとめて返す", () =>
  provided(
    Effect.gen(function* learnsFromMemories() {
      const outcomes = yield* learned;

      expect(outcomes).toMatchObject([
        { origin: "memory", sources: 2, accepted: 2, rejected: 0, created: 2 },
      ]);

      const all = yield* profileTraits(everything);

      expect(all).toMatchObject({
        rule: [{ ref: "owner_trait:2", scope: "repo-a", supports: 1, store: "memory" }],
        stack: [{ ref: "owner_trait:1", scope: "global", statement: "Use Neovim as the editor." }],
      });

      const other = yield* profileTraits({ ...everything, scope: Option.some("repo-b") });

      expect(Rec.keys(other)).toStrictEqual(["stack"]);
    }),
  ),
);

it.effect("一度読んだ源は読み直さない", () =>
  provided(
    Effect.gen(function* stopsAfterCursor() {
      yield* learned;
      const outcome = yield* step(learnsBoth);

      expect(outcome).toStrictEqual({ status: "idle" });
      expect(requests).toHaveLength(ONCE);
    }),
  ),
);

it.effect("書いて 1 分たたない源はまだ読まない", () =>
  provided(
    Effect.gen(function* waitsForSettledRows() {
      yield* setUp;
      const outcome = yield* step(learnsBoth);

      expect(outcome).toStrictEqual({ status: "idle" });
    }),
  ),
);

it.effect("原文に無い引用・候補でない特性・渡していない源への観察は捨てる", () =>
  provided(
    Effect.gen(function* rejectsUngrounded() {
      yield* learned;
      yield* settle;
      yield* writeMemory(writer)({ project: "assistant", name: "editor", content: `${EDITOR}。` });
      const outcomes = yield* drain((request) => [
        {
          action: "new",
          source: sourceWith("Neovim")(request),
          quote: "Emacs を愛用している",
          kind: "stack",
          limited: false,
          statement: "Use Emacs.",
          why: "",
        },
        {
          action: "supports",
          source: sourceWith("Neovim")(request),
          quote: "毎日 Neovim で書いている",
          trait: "owner_trait:99",
        },
        {
          action: "new",
          source: "memory:404",
          quote: "毎日 Neovim で書いている",
          kind: "stack",
          limited: false,
          statement: "From a source that was not given.",
          why: "",
        },
      ]);

      expect(outcomes).toMatchObject([{ accepted: 0, rejected: 3, retracted: 1 }]);
    }),
  ),
);

it.effect("根拠の作業メモを取り消すと特性も取り消す", () =>
  provided(
    Effect.gen(function* retractsWithSource() {
      yield* learned;
      yield* settle;
      yield* writeMemory(writer)({
        project: "repo-a",
        name: "lint",
        retract: true,
        reason: "誤り",
      });
      const outcomes = yield* drain(nothing);

      expect(outcomes).toMatchObject([{ origin: "memory", sources: 1, retracted: 1 }]);
      expect(requests).toHaveLength(ONCE);

      const all = yield* profileTraits(everything);

      expect(Rec.keys(all)).toStrictEqual(["stack"]);
    }),
  ),
);

it.effect("書き換えた作業メモが別の特性を示せば古い特性を置き換える", () =>
  provided(
    Effect.gen(function* supersedesTrait() {
      yield* learned;
      yield* settle;
      yield* writeMemory(writer)({
        project: "assistant",
        name: "editor",
        content: "Neovim をやめて Zed に移った",
      });
      yield* drain((request) => [
        {
          action: "replace",
          source: sourceWith("Zed")(request),
          quote: "Zed に移った",
          trait: "owner_trait:1",
          kind: "stack",
          limited: false,
          statement: "Use Zed as the editor.",
          why: "",
        },
      ]);
      const all = yield* profileTraits(everything);

      expect(all).toMatchObject({
        stack: [{ ref: "owner_trait:3", statement: "Use Zed as the editor." }],
      });
    }),
  ),
);

it.effect("別のプロジェクトの根拠にも支えられた特性は global にする", () =>
  provided(
    Effect.gen(function* promotesScope() {
      yield* learned;
      yield* settle;
      yield* writeMemory(writer)({
        project: "repo-b",
        name: "lint",
        description: "lint",
        content: "repo-b でも lint の抑止コメントは禁止",
      });
      const outcomes = yield* drain((request) => [
        {
          action: "supports",
          source: sourceWith("repo-b")(request),
          quote: "lint の抑止コメントは禁止",
          trait: "owner_trait:2",
        },
      ]);

      expect(outcomes).toMatchObject([{ accepted: 1, touched: 1 }]);

      const all = yield* profileTraits(everything);

      expect(all).toMatchObject({ rule: [{ ref: "owner_trait:2", scope: "global", supports: 2 }] });
    }),
  ),
);

/** @hime5 watashi-mcp.trait-build.test.many-sources */
const MANY_SOURCES = 20;

/** @hime5 watashi-mcp.trait-build.test.supported */
const SUPPORTED = MANY_SOURCES + ONCE;

const supportsFromAll: Respond = (request) =>
  pipe(
    request.sources,
    Arr.map((source) => ({
      action: "supports" as const,
      source: source.ref,
      quote: "lint の抑止は禁止",
      trait: "owner_trait:2",
    })),
  );

const lintMemo = (index: number): ReturnType<ReturnType<typeof writeMemory>> =>
  writeMemory(writer)({
    project: "repo-a",
    name: `lint-${String(index)}`,
    description: "lint",
    content: `${String(index)} 回目: lint の抑止は禁止`,
  });

it.effect("1 回の D1 の文に入りきらない数の根拠を持つ特性も保存する", () =>
  provided(
    Effect.gen(function* savesManyEvidence() {
      yield* learned;
      yield* settle;
      yield* Effect.forEach(Arr.range(ONCE, MANY_SOURCES), lintMemo, { concurrency: 1 });
      yield* drain(supportsFromAll);
      const all = yield* profileTraits(everything);

      expect(all).toMatchObject({ rule: [{ ref: "owner_trait:2", supports: SUPPORTED }] });
    }),
  ),
);
