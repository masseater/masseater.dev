import { Schema } from "effect";
import { UiSchema } from "effect/ui";

import { SearchChange } from "#/shared/filter-ranking/index.ts";

/** @stability experimental */
export const RankingMessage = UiSchema.TaggedEnum({
  Picked: { change: SearchChange },
  ToggledSong: { id: Schema.Int },
});
