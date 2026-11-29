import { UiSchema } from "@effect/ui";
import { Schema } from "effect";

/** @stability experimental */
export const ViewerRequest = UiSchema.TaggedEnum({
  Deselect: { id: Schema.Int },
  Focus: { id: Schema.Int, tile: Schema.Int },
});

export type ViewerRequestValue = typeof ViewerRequest.Type;
