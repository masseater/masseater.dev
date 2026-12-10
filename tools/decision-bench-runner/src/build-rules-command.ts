import { runMainWith } from "@r_masseater/node-repo/node-main";
import { TaskIdSchema } from "bench-summary/schema";
import type { TaskId } from "bench-summary/schema";
import { Effect, Number as Num, Schema, Array as Arr, pipe } from "effect";

import { NOUL_CRITERIA, RULE_THEMES } from "#/item/index.ts";
import type { Item, NoulItem } from "#/item/index.ts";
import { askThrice, splitOf, tally, writeLabeled } from "#/label-items/index.ts";
import { Opus, benchLayer } from "#/runtime.ts";

const TASK: TaskId = TaskIdSchema.enums.rules;

/** @hime5 decision-bench-runner.build-rules-command.pairs-per-round */
const PAIRS_PER_ROUND = 5;

/** @hime5 decision-bench-runner.build-rules-command.concurrency */
const CONCURRENCY = 12;

/** @hime5 decision-bench-runner.build-rules-command.min-articles */
const MIN_ARTICLES = 8;

/** @hime5 decision-bench-runner.build-rules-command.max-articles */
const MAX_ARTICLES = 12;

/** @hime5 decision-bench-runner.build-rules-command.max-regulation-chars */
const MAX_REGULATION_CHARS = 1500;

/** @hime5 decision-bench-runner.build-rules-command.first-article */
const FIRST_ARTICLE = 1;

/** @hime5 decision-bench-runner.build-rules-command.no-earlier */
const NO_EARLIER = 0;

/** @hime5 decision-bench-runner.build-rules-command.first-round */
const FIRST_ROUND = 0;

/** @hime5 decision-bench-runner.build-rules-command.second-round */
const SECOND_ROUND = 1;

/** @hime5 decision-bench-runner.build-rules-command.source */
const SOURCE = "Claude Opus 5.5 で生成した架空の社内規程と事例";

/** @hime5 decision-bench-runner.build-rules-command.license */
const LICENSE = "CC BY-SA 4.0";

/** @hime5 decision-bench-runner.build-rules-command.generator-system */
const GENERATOR_SYSTEM =
  "あなたは日本企業の社内規程と、その運用で起きる判断事例を作る作成者です。指定の形式で返してください。";

/** @hime5 decision-bench-runner.build-rules-command.regulation-schema-codec */
const RegulationSchema = Schema.Struct({
  articles: Schema.Array(Schema.Struct({ title: Schema.String, body: Schema.String })),
});

/** @hime5 decision-bench-runner.build-rules-command.cases-schema-codec */
const CasesSchema = Schema.Struct({
  pairs: Schema.Array(
    Schema.Struct({
      criterion: Schema.String,
      compliant: Schema.String,
      violating: Schema.String,
    }),
  ),
});

/** @hime5 decision-bench-runner.build-rules-command.regulation-schema */
const regulationSchema = {
  type: "object",
  properties: {
    articles: {
      type: "array",
      minItems: MIN_ARTICLES,
      maxItems: MAX_ARTICLES,
      items: {
        type: "object",
        properties: {
          title: { type: "string", description: "条の見出し（例: 適用範囲）" },
          body: { type: "string", description: "条文（1〜4文）" },
        },
        required: ["title", "body"],
        additionalProperties: false,
      },
    },
  },
  required: ["articles"],
  additionalProperties: false,
};

const situationSchema = (answer: string): object => ({
  type: "string",
  description: `問いの答えが「${answer}」になる、社員や部署が実際に取った行動の事例（2〜5文）`,
});

/** @hime5 decision-bench-runner.build-rules-command.cases-schema */
const casesSchema = {
  type: "object",
  properties: {
    pairs: {
      type: "array",
      minItems: PAIRS_PER_ROUND,
      maxItems: PAIRS_PER_ROUND,
      items: {
        type: "object",
        properties: {
          criterion: {
            type: "string",
            description: "事例が規程に適合するかを問う、はい・いいえで答える問い",
          },
          compliant: situationSchema("はい"),
          violating: situationSchema("いいえ"),
        },
        required: ["criterion", "compliant", "violating"],
        additionalProperties: false,
      },
    },
  },
  required: ["pairs"],
  additionalProperties: false,
};

const regulationPrompt = (theme: string): string =>
  pipe(
    [
      `テーマ「${theme}」について、架空の会社の社内規程を${MIN_ARTICLES}〜${MAX_ARTICLES}条で作ってください。`,
      "第1条は目的、第2条は用語の定義にしてください。",
      "金額や日数の基準、例外、承認者、手続きの順序を含め、ある条が別の条を参照したり、別の条の例外を定めたりする箇所を複数入れてください。",
      `全体で${MAX_REGULATION_CHARS}字以内にしてください。`,
      "実在の企業名や個人名は使わないでください。",
    ],
    Arr.join("\n"),
  );

const avoidLines = (earlier: readonly string[]): readonly string[] => {
  if (earlier.length === NO_EARLIER) {
    return [];
  }
  return [
    "次の問いとは別の事例にし、同じ論点を繰り返さないでください。",
    ...pipe(
      earlier,
      Arr.map((criterion) => `- ${criterion}`),
    ),
  ];
};

const casesPrompt = (regulation: string, earlier: readonly string[]): string =>
  pipe(
    [
      "次の社内規程について、規程全体を読まないと判断できない事例の対と問いを作ってください。",
      "",
      regulation,
      "",
      `対を${PAIRS_PER_ROUND}組作ってください。各組は、事例が規程に適合するかを問う1つの問いと、答えが「はい」になる事例と「いいえ」になる事例の2つからなります。`,
      "対の2つの事例はほぼ同じ文にし、金額、日付、役職、手続きの順序、例外の条件のどれか1か所だけを変えて答えが逆になるようにしてください。",
      "どの事例も、判断に2つ以上の条を組み合わせる必要があるようにしてください。定義、例外、参照先の条を読み落とすと間違える対を半分以上含めてください。",
      "問いは「適合しているか」のように肯定の形で書き、条番号は書かず、どの条が関係するかは読み手が規程から探すようにしてください。",
      "実在の企業名や個人名は使わないでください。",
      ...avoidLines(earlier),
    ],
    Arr.join("\n"),
  );

const renderRegulation = (regulation: typeof RegulationSchema.Type): string =>
  pipe(
    regulation.articles,
    Arr.map(({ title, body }, index) => `第${index + FIRST_ARTICLE}条（${title}）${body}`),
    Arr.join("\n"),
  );

const generateRegulation = Effect.fn("generateRegulation")(function* generateRegulation(
  theme: string,
) {
  const opus = yield* Opus;
  const { output, costUsd } = yield* opus.ask({
    system: GENERATOR_SYSTEM,
    prompt: regulationPrompt(theme),
    schema: RegulationSchema,
    jsonSchema: regulationSchema,
    sample: FIRST_ROUND,
  });
  return { regulation: renderRegulation(output), costUsd };
});

const generateCases = Effect.fn("generateCases")(function* generateCases(
  regulation: string,
  earlier: readonly string[],
  round: number,
) {
  const opus = yield* Opus;
  return yield* opus.ask({
    system: GENERATOR_SYSTEM,
    prompt: casesPrompt(regulation, earlier),
    schema: CasesSchema,
    jsonSchema: casesSchema,
    sample: round,
  });
});

const splitByIntent = (agreement: number, asIntended: boolean): Item["split"] => {
  if (asIntended) {
    return splitOf(agreement);
  }
  return "hard";
};

const toDrafts = (
  pair: (typeof CasesSchema.Type)["pairs"][number],
  index: number,
): readonly Readonly<{
  key: string;
  situation: string;
  criterion: string;
  intended: boolean;
}>[] => [
  { key: `${index}a`, situation: pair.compliant, criterion: pair.criterion, intended: true },
  { key: `${index}b`, situation: pair.violating, criterion: pair.criterion, intended: false },
];

const generateTheme = Effect.fn("generateTheme")(function* generateTheme(
  theme: string,
  themeIndex: number,
) {
  const { regulation, costUsd } = yield* generateRegulation(theme);
  const first = yield* generateCases(regulation, [], FIRST_ROUND);
  const second = yield* generateCases(
    regulation,
    pipe(
      first.output.pairs,
      Arr.map(({ criterion }) => criterion),
    ),
    SECOND_ROUND,
  );
  return {
    theme,
    themeIndex,
    regulation,
    drafts: pipe(
      [...first.output.pairs, ...second.output.pairs],
      Arr.flatMap((pair, index) => toDrafts(pair, index)),
    ),
    costUsd: costUsd + first.costUsd + second.costUsd,
  };
});

const labelDraft = Effect.fn("labelDraft")(function* labelDraft(
  draft: Readonly<{
    theme: string;
    themeIndex: number;
    key: string;
    regulation: string;
    situation: string;
    criterion: string;
    intended: boolean;
  }>,
) {
  const question = {
    type: "noul" as const,
    text: `規程:\n${draft.regulation}\n\n事例:\n${draft.situation}`,
    criteria: draft.criterion,
    options: NOUL_CRITERIA,
  };
  const { answers, costUsd } = yield* askThrice(question);
  const { mode, agreement } = tally(answers);
  const item: NoulItem = {
    id: `${TASK}-${draft.themeIndex}-${draft.key}`,
    ...question,
    gold: mode === "true",
    gold_source: "llm",
    agreement,
    source: `${SOURCE}（テーマ: ${draft.theme}）`,
    license: LICENSE,
    split: splitByIntent(agreement, mode === String(draft.intended)),
  };
  return { item, costUsd };
});

export const runBuildRules = (): void => {
  Effect.gen(function* buildRules() {
    const generated = yield* Effect.forEach(RULE_THEMES, generateTheme, {
      concurrency: CONCURRENCY,
    });
    const drafts = pipe(
      generated,
      Arr.flatMap(({ theme, themeIndex, regulation, drafts: themeDrafts }) =>
        pipe(
          themeDrafts,
          Arr.map((draft) => ({ theme, themeIndex, regulation, ...draft })),
        ),
      ),
    );
    const labeled = yield* Effect.forEach(drafts, labelDraft, { concurrency: CONCURRENCY });
    const items = pipe(
      labeled,
      Arr.map(({ item }) => item),
    );
    const costs = pipe(
      [...generated, ...labeled],
      Arr.map(({ costUsd }) => costUsd),
    );
    yield* writeLabeled(TASK, items, { opusCostUsd: Num.sumAll(costs) });
  }).pipe(
    Effect.scoped,
    runMainWith({ serviceName: "decision-bench-build-rules", services: benchLayer }),
  );
};
