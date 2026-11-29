import { UiSchema } from "@effect/ui";
import { Schema } from "effect";

import { SearchChange } from "#/features/filter-ranking/index.ts";

/** @stability experimental */
export const RankingMessage = UiSchema.TaggedEnum({
  Picked: { change: SearchChange },
  ToggledSong: { id: Schema.Int },
});
