import { AtSchema } from "@masseater.dev/fumx-studio/studio";
import { Schema } from "effect";

/** @hime5 ai-produced.kuraku-narikake.score-schema.text */
const Text = Schema.String;
const maybe = Schema.optionalKey;
/** @hime5 ai-produced.kuraku-narikake.score-schema.times */
const Times = Schema.Array(Schema.Finite);
/** @hime5 ai-produced.kuraku-narikake.score-schema.loop-part */
const LoopPart = Schema.Struct({ steps: Schema.Finite, count: Schema.Finite });

/** @hime5 ai-produced.score-schema.timed */
const Timed = { at: AtSchema, seconds: Schema.Finite };

/** @hime5 ai-produced.kuraku-narikake.score-schema.edit-schema */
const EditSchema = Schema.Union([
  Schema.Struct({ kind: Schema.Literal("mute"), ...Timed }),
  Schema.Struct({ kind: Schema.Literal("reverse"), ...Timed }),
  Schema.Struct({ kind: Schema.Literal("tapeStop"), ...Timed, endRate: Schema.Finite }),
  Schema.Struct({
    kind: Schema.Literal("repeat"),
    ...Timed,
    count: Schema.Finite,
    semitones: maybe(Schema.Finite),
  }),
  Schema.Struct({
    kind: Schema.Literal("loop"),
    from: AtSchema,
    parts: Schema.Array(LoopPart),
    to: AtSchema,
  }),
]);

export type CueEdit = typeof EditSchema.Type;

/** @hime5 ai-produced.kuraku-narikake.score-schema.cues-schema */
export const CuesSchema = Schema.Struct({
  kicks: Times,
  snares: Times,
  edits: Schema.Array(EditSchema),
  drumEdits: Schema.Array(EditSchema),
  flashes: Schema.Array(Schema.Struct({ from: AtSchema, to: AtSchema })),
  roots: Times,
});

/** @hime5 ai-produced.kuraku-narikake.score-schema.point-schema */
const PointSchema = Schema.Struct({
  at: AtSchema,
  shift: maybe(Schema.Finite),
  value: Schema.Finite,
});

/** @hime5 ai-produced.kuraku-narikake.score-schema.automation-schema */
export const AutomationSchema = Schema.Struct({
  drumLowPass: Schema.Array(PointSchema),
  drumHighPass: Schema.Array(PointSchema),
  museumLowPass: Schema.Array(PointSchema),
  mainGain: Schema.Array(PointSchema),
  museumGain: Schema.Array(PointSchema),
  breakHighPass: Schema.Array(PointSchema),
});

export type Automation = typeof AutomationSchema.Type;

export type CurveName = keyof Automation;

/** @hime5 ai-produced.kuraku-narikake.score-schema.role-schema */
export const RoleSchema = Schema.Enum({
  main: "main",
  plate: "plate",
  delay: "delay",
  museum: "museum",
  direct: "direct",
  top: "top",
} as const);

export type Role = typeof RoleSchema.Type;

/** @hime5 ai-produced.kuraku-narikake.score-schema.filter-schema */
const FilterSchema = Schema.Union([
  Schema.Struct({
    svf: Schema.Literals(["low", "high"]),
    cutoff: Schema.Finite,
    resonance: Schema.Finite,
  }),
  Schema.Struct({
    svf: Schema.Literals(["low", "high"]),
    curve: Schema.Literal("breakHighPass"),
    resonance: Schema.Finite,
  }),
  Schema.Struct({
    biquad: Schema.Literals(["peak", "low", "high"]),
    hertz: Schema.Finite,
    gain: Schema.Finite,
    resonance: Schema.Finite,
  }),
  Schema.Struct({ drive: Schema.Finite, post: Schema.Finite }),
]);

export type Filter = typeof FilterSchema.Type;

/** @hime5 ai-produced.score-schema.window */
const Window = { from: AtSchema, to: AtSchema };
/** @hime5 ai-produced.kuraku-narikake.score-schema.boost */
const Boost = Schema.Struct({ ...Window, gain: Schema.Finite });

/** @hime5 ai-produced.kuraku-narikake.score-schema.step-schema */
const StepSchema = Schema.Union([
  Schema.Struct({
    op: Schema.Literal("flush"),
    into: RoleSchema,
    lane: Text,
    mono: maybe(Schema.Boolean),
  }),
  Schema.Struct({ op: Schema.Literal("gather"), into: RoleSchema, lane: Text }),
  Schema.Struct({ op: Schema.Literal("empty"), into: RoleSchema, mono: Schema.Boolean }),
  Schema.Struct({
    op: Schema.Literal("filter"),
    bus: RoleSchema,
    chain: Schema.Array(FilterSchema),
  }),
  Schema.Struct({
    op: Schema.Literal("compress"),
    bus: RoleSchema,
    threshold: Schema.Finite,
    ratio: Schema.Finite,
    attack: Schema.Finite,
    release: Schema.Finite,
    makeup: Schema.Finite,
  }),
  Schema.Struct({
    op: Schema.Literal("tremolo"),
    bus: RoleSchema,
    rate: Schema.Finite,
    depth: Schema.Finite,
  }),
  Schema.Struct({
    op: Schema.Literal("chorus"),
    bus: RoleSchema,
    depth: Schema.Finite,
    rate: Schema.Finite,
    amount: Schema.Finite,
  }),
  Schema.Struct({
    op: Schema.Literal("phaser"),
    bus: RoleSchema,
    rate: Schema.Finite,
    low: Schema.Finite,
    high: Schema.Finite,
    feedback: Schema.Finite,
    amount: Schema.Finite,
    ...Window,
  }),
  Schema.Struct({
    op: Schema.Literal("width"),
    bus: RoleSchema,
    width: Schema.Finite,
    monoBelow: Schema.Finite,
  }),
  Schema.Struct({
    op: Schema.Literal("widen"),
    bus: RoleSchema,
    milliseconds: Schema.Finite,
    amount: Schema.Finite,
    highPass: Schema.Finite,
  }),
  Schema.Struct({
    op: Schema.Literal("send"),
    from: RoleSchema,
    into: RoleSchema,
    gain: Schema.Finite,
    boost: maybe(Boost),
  }),
  Schema.Struct({
    op: Schema.Literal("duck"),
    bus: RoleSchema,
    by: Schema.Literals(["kicks", "hits"]),
    depth: Schema.Finite,
  }),
  Schema.Struct({ op: Schema.Literal("scale"), bus: RoleSchema, gain: Schema.Finite }),
  Schema.Struct({
    op: Schema.Literal("mix"),
    from: RoleSchema,
    into: RoleSchema,
    gain: Schema.Finite,
  }),
  Schema.Struct({ op: Schema.Literal("stereo"), bus: RoleSchema }),
]);

export type Step = typeof StepSchema.Type;

/** @hime5 ai-produced.kuraku-narikake.score-schema.track-schema */
const TrackSchema = Schema.Struct({
  name: Text,
  drum: maybe(Schema.Boolean),
  steps: Schema.Array(StepSchema),
});

/** @hime5 ai-produced.kuraku-narikake.score-schema.mix-schema */
export const MixSchema = Schema.Struct({
  order: Schema.Array(Text),
  returns: Schema.Struct({ delay: Schema.Finite, reverb: Schema.Finite, museum: Schema.Finite }),
  tracks: Schema.Array(TrackSchema),
});

export type Mix = typeof MixSchema.Type;

export type Track = Mix["tracks"][number];

/** @hime5 ai-produced.kuraku-narikake.score-schema.span-schema */
const SpanSchema = Schema.Struct({
  from: AtSchema,
  to: maybe(AtSchema),
  after: maybe(Schema.Finite),
});

/** @hime5 ai-produced.kuraku-narikake.score-schema.closed-schema */
const ClosedSchema = Schema.Struct({ from: AtSchema, to: AtSchema });

export type TimeSpan = typeof SpanSchema.Type;

/** @hime5 ai-produced.kuraku-narikake.score-schema.sections-schema */
export const SectionsSchema = Schema.Struct({
  museum: ClosedSchema,
  hallRise: ClosedSchema,
  museumOpen: Schema.Array(ClosedSchema),
  museumShown: Schema.Array(ClosedSchema),
  masterOpen: ClosedSchema,
  drumLowPass: Schema.Array(SpanSchema),
  drumHighPass: Schema.Array(SpanSchema),
  museumLowPass: Schema.Array(SpanSchema),
});
