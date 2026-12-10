import { Schema } from "effect";
import { UiSchema } from "effect/ui";

import { SearchChange } from "#/filter-ranking/index.ts";

/**
 * @hime5 nimado.ranking-message.ranking-message
 * @stability experimental
 */
export const RankingMessage = UiSchema.TaggedEnum({
  Picked: { change: SearchChange },
  ToggledSong: { id: Schema.Int },
});
