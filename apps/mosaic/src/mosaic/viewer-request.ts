import { Schema } from "effect";
import { UiSchema } from "effect/ui";

/**
 * @hime5 mosaic.viewer-request.viewer-request
 * @stability experimental
 */
export const ViewerRequest = UiSchema.TaggedEnum({
  Deselect: { id: Schema.Int },
  Focus: { id: Schema.Int, tile: Schema.Int },
});

export type ViewerRequestValue = typeof ViewerRequest.Type;
