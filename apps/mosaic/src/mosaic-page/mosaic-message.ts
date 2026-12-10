import { Schema } from "effect";
import { UiSchema } from "effect/ui";

/**
 * @hime5 mosaic.mosaic-message.viewer-status
 * @stability experimental
 */
export const ViewerStatus = Schema.Enum({
  empty: "empty",
  loading: "loading",
  ready: "ready",
} as const);

/**
 * @hime5 mosaic.mosaic-message.mosaic-message
 * @stability experimental
 */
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
