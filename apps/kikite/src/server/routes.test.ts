import { describe, expect, it } from "@effect/vitest";
import { Array as Arr, Effect, Layer, Option, Schema, Stream, pipe } from "effect";
import type { Cause } from "effect";
import { HttpRouter } from "effect/http";

import {
  CORRECTION_PATH,
  CorrectionRequest,
  QUESTION_PATH,
  QuestionRequest,
  RESEARCH_PATH,
  ResearchRequest,
  SUMMARY_PATH,
  SummaryRequest,
} from "#/api/index.ts";
import type { CorrectionBody, QuestionBody, ResearchBody, SummaryBody } from "#/api/index.ts";
import { GenerationFailed } from "#/generate-interview/index.test.support.ts";
import { Generator } from "#/generate-interview/index.ts";

import { routes } from "./routes.ts";

type Generation = (typeof Generator.Service)["stream"] extends (generation: infer Input) => unknown
  ? Input
  : never;
/** @hime5 kikite.routes.test.reply */
type Reply = (generation: Generation) => Stream.Stream<string, GenerationFailed>;
/** @hime5 kikite.routes.test.scripted */
type Scripted = Readonly<{ generations: Generation[]; layer: Layer.Layer<Generator> }>;
/** @hime5 kikite.routes.test.answer */
type Answer = Readonly<{ status: number; text: string }>;

/** @hime5 kikite.routes.test.ok */
const OK = 200;

/** @hime5 kikite.routes.test.bad-request */
const BAD_REQUEST = 400;

/** @hime5 kikite.routes.test.question */
const QUESTION: QuestionBody = {
  summary: Option.none(),
  recent: "本人: メモが散らかっている",
  asked: [],
  leads: [{ topic: "メモの整理術", detail: "置き場を 1 つに決める", source: "" }],
};

/** @hime5 kikite.routes.test.research */
const RESEARCH: ResearchBody = {
  summary: { theme: "メモの置き場", points: ["散らかる"], open: [], next: [] },
  recent: "本人: メモが散らかっている",
  known: [],
  memory: ["前回のテーマ: 3D 酔い"],
};

/** @hime5 kikite.routes.test.correction */
const CORRECTION: CorrectionBody = {
  context: "テーマ: 文字起こし",
  lines: [{ id: 3, text: "右にオゾンコシが出る" }],
};

/** @hime5 kikite.routes.test.summary */
const SUMMARY: SummaryBody = {
  previous: Option.none(),
  transcript: "本人: メモが散らかっている",
};

/** @hime5 kikite.routes.test.question-json */
const questionJson = Schema.encodeEffect(Schema.fromJsonString(QuestionRequest))(QUESTION);

/** @hime5 kikite.routes.test.summary-json */
const summaryJson = Schema.encodeEffect(Schema.fromJsonString(SummaryRequest))(SUMMARY);

/** @hime5 kikite.routes.test.research-json */
const researchJson = Schema.encodeEffect(Schema.fromJsonString(ResearchRequest))(RESEARCH);

/** @hime5 kikite.routes.test.correction-json */
const correctionJson = Schema.encodeEffect(Schema.fromJsonString(CorrectionRequest))(CORRECTION);

const scripted = (reply: Reply, found = ""): Scripted => {
  const generations: Generation[] = [];
  const layer = Layer.succeed(
    Generator,
    Generator.of({
      stream: (generation) => {
        generations.push(generation);
        return reply(generation);
      },
      research: (generation) => {
        generations.push(generation);
        return Effect.succeed(found);
      },
    }),
  );
  return { generations, layer };
};

const answerOf = (response: Response): Effect.Effect<Answer> =>
  Effect.map(
    Effect.promise(() => response.text()),
    (text) => ({ status: response.status, text }),
  );

const post = (layer: Layer.Layer<Generator>, path: string, body: string): Effect.Effect<Answer> =>
  Effect.acquireUseRelease(
    Effect.sync(() =>
      HttpRouter.toWebHandler(routes.pipe(Layer.provideMerge(layer)), { disableLogger: true }),
    ),
    ({ handler }) =>
      pipe(
        Effect.promise(() =>
          handler(
            new Request(`http://localhost${path}`, {
              method: "POST",
              headers: { "content-type": "application/json" },
              body,
            }),
          ),
        ),
        Effect.flatMap(answerOf),
      ),
    ({ dispose }) => Effect.promise(dispose),
  );

const firstOf = (
  generations: readonly Generation[],
): Effect.Effect<Generation, Cause.NoSuchElementError> => Effect.fromOption(Arr.head(generations));

/** @hime5 kikite.routes.test.streams-question */
const streamsQuestion = Effect.gen(function* streamsQuestion() {
  const { generations, layer } = scripted(() =>
    Stream.make("方針: concrete\n根拠: 「散らかっている」", "\n質問: どこに？"),
  );
  const body = yield* questionJson;
  const response = yield* post(layer, QUESTION_PATH, body);

  expect(response).toStrictEqual({
    status: OK,
    text: "方針: concrete\n根拠: 「散らかっている」\n質問: どこに？",
  });

  const generation = yield* firstOf(generations);

  expect(generation.model).toBe("opus");
  expect(generation.prompt.system).toContain("find（テーマを探す）");
  expect(generation.prompt.user).toContain("メモが散らかっている");
  expect(generation.prompt.user).toContain("メモの整理術 / 置き場を 1 つに決める");
});

/** @hime5 kikite.routes.test.appends-failure */
const appendsFailure = Effect.gen(function* appendsFailure() {
  const { layer } = scripted(() => Stream.fail(GenerationFailed.make({ message: "401" })));
  const body = yield* questionJson;
  const response = yield* post(layer, QUESTION_PATH, body);

  expect(response.text).toBe("\nエラー: 401");
});

/** @hime5 kikite.routes.test.decodes-summary */
const decodesSummary = Effect.gen(function* decodesSummary() {
  const { generations, layer } = scripted(() =>
    Stream.make(
      '```json\n{"theme":"メモの置き場","points":["散らかる"],"open":[],"next":["見返す頻度"]}\n```',
    ),
  );
  const body = yield* summaryJson;
  const response = yield* post(layer, SUMMARY_PATH, body);

  expect(response).toStrictEqual({
    status: OK,
    text: '{"theme":"メモの置き場","points":["散らかる"],"open":[],"next":["見返す頻度"]}',
  });

  const generation = yield* firstOf(generations);

  expect(generation.model).toBe("opus");
});

/** @hime5 kikite.routes.test.decodes-research */
const decodesResearch = Effect.gen(function* decodesResearch() {
  const { generations, layer } = scripted(
    () => Stream.empty,
    '調べました。\n{"leads":[{"topic":"VR 酔い対策","detail":"視野を狭めると酔いにくい","source":"https://example.com"}]}',
  );
  const body = yield* researchJson;
  const response = yield* post(layer, RESEARCH_PATH, body);

  expect(response).toStrictEqual({
    status: OK,
    text: '{"leads":[{"topic":"VR 酔い対策","detail":"視野を狭めると酔いにくい","source":"https://example.com"}]}',
  });

  const generation = yield* firstOf(generations);

  expect(generation.prompt.user).toContain("前回のテーマ: 3D 酔い");
});

/** @hime5 kikite.routes.test.decodes-correction */
const decodesCorrection = Effect.gen(function* decodesCorrection() {
  const { generations, layer } = scripted(() =>
    Stream.make('{"lines":[{"id":3,"text":"右に文字起こしが出る"}]}'),
  );
  const body = yield* correctionJson;
  const response = yield* post(layer, CORRECTION_PATH, body);

  expect(response).toStrictEqual({
    status: OK,
    text: '{"lines":[{"id":3,"text":"右に文字起こしが出る"}]}',
  });

  const generation = yield* firstOf(generations);

  expect(generation.model).toBe("sonnet");
});

/** @hime5 kikite.routes.test.rejects-body */
const rejectsBody = Effect.gen(function* rejectsBody() {
  const { generations, layer } = scripted(() => Stream.empty);
  const response = yield* post(layer, QUESTION_PATH, '{"recent":1}');

  expect(response.status).toBe(BAD_REQUEST);
  expect(generations).toStrictEqual([]);
});

describe("routes", () => {
  it.effect(
    "streams the question with every strategy for the model to pick",
    () => streamsQuestion,
  );

  it.effect("appends the failure to the question stream", () => appendsFailure);

  it.effect("decodes the summary out of the generated text", () => decodesSummary);

  it.effect("decodes the leads the researcher found", () => decodesResearch);

  it.effect("decodes the corrected transcript", () => decodesCorrection);

  it.effect("rejects a body that is not a question request", () => rejectsBody);
});
