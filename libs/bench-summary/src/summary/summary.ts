import { Schema } from "effect";

/** @hime5 bench-summary.summary.task-ids */
export const TaskIdSchema = Schema.Enum({
  jnli: "jnli",
  rules: "rules",
} as const);

/** @hime5 bench-summary.summary.task-format-schema */
const TaskFormatSchema = Schema.Enum({
  choice: "choice",
  noul: "noul",
  score: "score",
} as const);

const ChoiceViaSchema = Schema.Literals([
  TaskFormatSchema.enums.choice,
  TaskFormatSchema.enums.noul,
]);

/** @hime5 bench-summary.summary.label-stats-schema */
export const LabelStatsSchema = Schema.Struct({
  task: TaskIdSchema,
  items: Schema.Finite,
  hard: Schema.Finite,
  opusCostUsd: Schema.Finite,
  opusMatchesHuman: Schema.optionalKey(Schema.Finite),
  opusSampled: Schema.optionalKey(Schema.Finite),
});

/** @hime5 bench-summary.summary.calibration-bin-schema */
const CalibrationBinSchema = Schema.Struct({
  meanPredicted: Schema.Finite,
  observedFrequency: Schema.Finite,
  count: Schema.Finite,
});

/** @hime5 bench-summary.summary.calibration-schema */
const CalibrationSchema = Schema.Union([
  Schema.Struct({
    status: Schema.Literal("measured"),
    ece: Schema.Finite,
    brier: Schema.Finite,
    forecasts: Schema.Finite,
    curve: Schema.Array(CalibrationBinSchema),
  }),
  Schema.Struct({ status: Schema.Literal("unavailable") }),
]);

/** @hime5 bench-summary.summary.interval-schema */
const IntervalSchema = Schema.Struct({ lower: Schema.Finite, upper: Schema.Finite });

/** @hime5 bench-summary.summary.pairs-schema */
const PairsSchema = Schema.Union([
  Schema.Struct({
    status: Schema.Literal("measured"),
    accuracy: Schema.Finite,
    count: Schema.Finite,
    interval: IntervalSchema,
  }),
  Schema.Struct({ status: Schema.Literal("unavailable") }),
]);

/** @hime5 bench-summary.summary.metric-schema */
const MetricSchema = Schema.Struct({
  total: Schema.Finite,
  failed: Schema.Finite,
  coverage: Schema.Finite,
  raw: Schema.Finite,
  accuracy: Schema.Finite,
  chance: Schema.Finite,
  skill: Schema.Finite,
  skillInterval: IntervalSchema,
  calibration: CalibrationSchema,
  pairs: PairsSchema,
});

/** @hime5 bench-summary.summary.task-result-schema */
const TaskResultSchema = Schema.Struct({
  task: TaskIdSchema,
  label: Schema.String,
  metric: Schema.Literals(["macro-f1", "balanced-accuracy", "normalized-mae"]),
  format: TaskFormatSchema,
  support: Schema.Literals(["supported", "unsupported"]),
  test: MetricSchema,
  hard: MetricSchema,
  p50Ms: Schema.Finite,
  p95Ms: Schema.Finite,
  p50IntervalMs: Schema.optionalKey(IntervalSchema),
  p95IntervalMs: Schema.optionalKey(IntervalSchema),
  costUsd: Schema.Finite,
});

/** @hime5 bench-summary.summary.model-result-schema */
const ModelResultSchema = Schema.Struct({
  provider: Schema.Literals(["openrouter"]),
  model: Schema.String,
  label: Schema.String,
  choiceVia: ChoiceViaSchema,
  index: Schema.Finite,
  costUsd: Schema.Finite,
  tasks: Schema.Array(TaskResultSchema),
});

/** @hime5 bench-summary.summary.summary-schema */
export const SummarySchema = Schema.Struct({
  generatedAt: Schema.String,
  models: Schema.Array(ModelResultSchema),
  labeling: Schema.Array(LabelStatsSchema),
});

export type Summary = typeof SummarySchema.Type;
export type TaskResult = typeof TaskResultSchema.Type;
export type TaskId = typeof TaskIdSchema.Type;
export type ChoiceVia = typeof ChoiceViaSchema.Type;
export type Support = TaskResult["support"];
export type Interval = typeof IntervalSchema.Type;

export const isSplitChoice = ({
  format,
  choiceVia,
}: Readonly<{ format: TaskResult["format"]; choiceVia: ChoiceVia }>): boolean =>
  format === TaskFormatSchema.enums.choice && choiceVia === TaskFormatSchema.enums.noul;
