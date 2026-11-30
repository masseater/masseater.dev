import { UiSchema } from "@effect/ui";
import type { Html } from "@effect/ui/html";
import { Schema } from "effect";

import { JOIN_KINDS, ProjectSchema } from "#/entities/project/index.ts";
import { DesignSchema, RollSchema } from "#/features/render-medley/index.ts";

export const FIELDS = ["src", "len", "shift", "at", "layer"] as const;

export type Field = (typeof FIELDS)[number];

/** @stability experimental */
export const Selection = UiSchema.TaggedEnum({
  Nothing: {},
  Block: { id: Schema.String },
  Join: { id: Schema.String },
});

/** @stability experimental */
export type AnySelection = typeof Selection.Type;

/** @stability experimental */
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

/** @stability experimental */
/** @stability experimental */
export const TimelinePageProps = Schema.Struct({ project: ProjectSchema, selection: Selection });

/** @stability experimental */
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

const ID = { id: Schema.String } as const;
const POINT = { x: Schema.Finite, y: Schema.Finite } as const;

/** @stability experimental */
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

/** @stability experimental */
export const TimelinePageEvents = UiSchema.TaggedEnum({ Selected: { selection: Selection } });

/** @stability experimental */
export type Markup = Html.H<TimelineMessage>;

export const TIMELINE = "timeline";

export const TIMELINE_MIDI = "timeline-midi";

export const PROTOTYPE = "prototype";

export const blockPlayId = (id: string): string => `blk:${id}`;

export const seamPlayId = (id: string): string => `seam:${id}`;

/** @stability experimental */
export type TimelineEvent = typeof TimelinePageEvents.Type;

/** @stability experimental */
export const blockSelected = (id: string): TimelineEvent =>
  TimelinePageEvents.Selected({ selection: Selection.Block({ id }) });
