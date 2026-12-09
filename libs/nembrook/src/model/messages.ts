import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import type { Html } from "effect/ui/html";

import { Selection } from "#/timeline/index.ts";

/** @hime5 nembrook.messages.tabs */
export const TABS = ["songs", "explore", "timeline", "release"] as const;

export type Tab = (typeof TABS)[number];

/**
 * @stability experimental
 * @hime5 nembrook.model.messages.nembrook-model
 */
export const NembrookModel = Schema.Struct({
  tab: Schema.Literals(TABS),
  project: Schema.String,
  creating: Schema.Boolean,
  name: Schema.String,
  typingBpm: Schema.Boolean,
  bpm: Schema.String,
  selection: Selection,
});

/** @stability experimental */
export type AnyNembrookModel = typeof NembrookModel.Type;

/** @hime5 nembrook.messages.value */
const VALUE = { value: Schema.String } as const;

/**
 * @stability experimental
 * @hime5 nembrook.model.messages.nembrook-message
 */
export const NembrookMessage = UiSchema.TaggedEnum({
  ClickedTab: { tab: Schema.Literals(TABS) },
  ChangedProjects: {},
  ChangedProject: { id: Schema.String },
  ClickedNewProject: {},
  UpdatedName: VALUE,
  SubmittedProject: {},
  CompletedAddProject: { ids: Schema.Array(Schema.String) },
  UpdatedBpm: VALUE,
  ChangedBpm: {},
  PlacedCandidate: { block: Schema.String },
  SelectedTimeline: { selection: Selection },
});

/** @stability experimental */
export type AnyNembrookMessage = typeof NembrookMessage.Type;

/**
 * @stability experimental
 * @hime5 nembrook.model.messages.markup
 */
export type Markup = Html.H<AnyNembrookMessage>;
