import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import type { Html } from "effect/ui/html";

import { JOIN_KINDS, ProjectSchema } from "#/project/index.ts";
import { DesignSchema, RollSchema } from "#/render-medley/index.ts";

/** @hime5 nembrook.timeline.messages.fields-by-name */
export const FIELD = {
  src: "src",
  len: "len",
  shift: "shift",
  at: "at",
  layer: "layer",
} as const;

export const FIELDS = [FIELD.src, FIELD.len, FIELD.shift, FIELD.at, FIELD.layer] as const;

export type Field = (typeof FIELDS)[number];

/**
 * @stability experimental
 * @hime5 nembrook.timeline.model.messages.selection
 */
export const Selection = UiSchema.TaggedEnum({
  Nothing: {},
  Block: { id: Schema.String },
  Join: { id: Schema.String },
});

/** @stability experimental */
export type AnySelection = typeof Selection.Type;

/**
 * @stability experimental
 * @hime5 nembrook.timeline.model.messages.drag
 */
export const Drag = UiSchema.TaggedEnum({
  Idle: {},
  Held: {
    id: Schema.String,
    x: Schema.Finite,
    y: Schema.Finite,
    dx: Schema.Finite,
    dy: Schema.Finite,
    moved: Schema.Boolean,
  },
});

/**
 * @stability experimental
 * @hime5 nembrook.timeline.model.messages.timeline-page-props
 */
export const TimelinePageProps = Schema.Struct({ project: ProjectSchema, selection: Selection });

/**
 * @stability experimental
 * @hime5 nembrook.timeline.model.messages.timeline-page-model
 */
export const TimelinePageModel = Schema.Struct({
  from: Schema.Int,
  drag: Drag,
  memoFor: Schema.String,
  memo: Schema.String,
  building: Schema.Boolean,
  note: Schema.String,
  problems: Schema.Array(Schema.String),
  roll: Schema.Array(RollSchema),
});

/** @stability experimental */
export type TimelineModel = typeof TimelinePageModel.Type;

/** @hime5 nembrook.timeline.messages.id */
const ID = { id: Schema.String } as const;

/** @hime5 nembrook.timeline.messages.point */
const POINT = { x: Schema.Finite, y: Schema.Finite } as const;

/**
 * @stability experimental
 * @hime5 nembrook.timeline.model.messages.timeline-page-message
 */
export const TimelinePageMessage = UiSchema.TaggedEnum({
  SubmittedAddBlock: { song: Schema.String },
  CompletedAddBlock: { ids: Schema.Array(Schema.String) },
  ClickedAddLayer: {},
  ClickedPlayAll: {},
  ClickedPlayMidi: {},
  RenderedMidi: {
    key: Schema.String,
    problems: Schema.Array(Schema.String),
    roll: Schema.Array(RollSchema),
    built: Schema.Int,
    reused: Schema.Int,
  },
  FailedMidi: { reason: Schema.String },
  SettledTable: { key: Schema.String, design: DesignSchema },
  PreparedMidi: {
    problems: Schema.Array(Schema.String),
    roll: Schema.Array(RollSchema),
    built: Schema.Int,
    reused: Schema.Int,
  },
  ClickedBar: { bar: Schema.Int },
  PressedBlock: { ...ID, ...POINT, button: Schema.Int },
  MovedPointer: POINT,
  ReleasedPointer: {},
  CancelledPointer: {},
  ClickedBlock: { ...ID, pointerType: Schema.String },
  ClickedJoin: ID,
  ClickedStep: { ...ID, field: Schema.Literals(FIELDS), delta: Schema.Int },
  ClickedPlayBlock: ID,
  ClickedDeleteBlock: ID,
  ClickedJoinKind: { ...ID, kind: Schema.Literals(JOIN_KINDS) },
  UpdatedMemo: { ...ID, value: Schema.String },
  ChangedMemo: ID,
  ClickedPlaySeam: ID,
  ClickedAskSeam: ID,
});

/** @stability experimental */
export type TimelineMessage = typeof TimelinePageMessage.Type;

/**
 * @stability experimental
 * @hime5 nembrook.timeline.model.messages.timeline-page-events
 */
export const TimelinePageEvents = UiSchema.TaggedEnum({ Selected: { selection: Selection } });

/**
 * @stability experimental
 * @hime5 nembrook.timeline.model.messages.markup
 */
export type Markup = Html.H<TimelineMessage>;

/** @hime5 nembrook.timeline.messages.timeline */
export const TIMELINE = "timeline";

/** @hime5 nembrook.timeline.messages.timeline-midi */
export const TIMELINE_MIDI = "timeline-midi";

/** @hime5 nembrook.timeline.messages.prototype */
export const PROTOTYPE = "prototype";

export const blockPlayId = (id: string): string => `blk:${id}`;

export const seamPlayId = (id: string): string => `seam:${id}`;

/** @stability experimental */
export type TimelineEvent = typeof TimelinePageEvents.Type;

/** @stability experimental */
export const blockSelected = (id: string): TimelineEvent =>
  TimelinePageEvents.Selected({ selection: Selection.Block({ id }) });
