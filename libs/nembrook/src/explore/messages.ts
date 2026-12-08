import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import type { Html } from "effect/ui/html";

import { EdgeSchema, PlacedSchema } from "#/candidate/index.ts";
import { AnswerSchema } from "#/pitch-idea/index.ts";
import { ProjectSchema } from "#/project/index.ts";

/** @hime5 nembrook.messages.kinds */
export const KINDS = ["stack", "join"] as const;

/** @stability experimental */
export const Pick = UiSchema.TaggedEnum({
  Stack: {
    play: Schema.String,
    songs: Schema.Array(PlacedSchema),
    bars: Schema.Int,
    chords: Schema.String,
  },
  Join: { play: Schema.String, from: EdgeSchema, to: EdgeSchema, shift: Schema.Int },
});

export type AnyPick = typeof Pick.Type;

/** @stability experimental */
export const ExplorePageProps = Schema.Struct({ project: ProjectSchema });

/** @stability experimental */
export const ExplorePageModel = Schema.Struct({
  kind: Schema.Literals(KINDS),
  hotOnly: Schema.Boolean,
  song: Schema.String,
  limit: Schema.Int,
  idea: Schema.String,
  busy: Schema.Boolean,
});

export type ExploreModel = typeof ExplorePageModel.Type;

/** @stability experimental */
export const ExplorePageMessage = UiSchema.TaggedEnum({
  ClickedKind: { kind: Schema.Literals(KINDS) },
  ToggledHotOnly: { checked: Schema.Boolean },
  ChangedSong: { key: Schema.String },
  ClickedMore: {},
  UpdatedIdea: { value: Schema.String },
  SubmittedIdea: {},
  CompletedInterpretIdea: { text: Schema.String, answer: AnswerSchema },
  ClickedListen: { pick: Pick },
  ClickedPlace: { pick: Pick },
  CompletedPlace: { ids: Schema.Array(Schema.String) },
  ClickedDropIdea: { id: Schema.String },
  ClickedAskIdea: { id: Schema.String, text: Schema.String },
});

/** @stability experimental */
export type ExploreMessage = typeof ExplorePageMessage.Type;

/** @stability experimental */
export const ExplorePageEvents = UiSchema.TaggedEnum({ Placed: { block: Schema.String } });

/** @stability experimental */
export type Markup = Html.H<ExploreMessage>;

/** @hime5 nembrook.messages.page */
export const PAGE = 30;

/** @hime5 nembrook.messages.idea */
export const IDEA = "idea";
