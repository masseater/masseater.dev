import { Schema } from "effect";
import { UiSchema } from "effect/ui";

/** @stability experimental */
export const ViewerStatus = Schema.Literals(["empty", "loading", "ready"]);

/** @stability experimental */
export const MosaicMessage = UiSchema.TaggedEnum({
  GotSeed: { seed: Schema.Int },
  Viewed: {
    status: ViewerStatus,
    selection: Schema.Option(Schema.Int),
    arrived: Schema.Boolean,
  },
  Restored: {},
  Searched: { query: Schema.String },
  ChoseHit: { tile: Schema.Int },
  ClosedTile: {},
});

/** @stability experimental */
export type MosaicMessageValue = typeof MosaicMessage.Type;
