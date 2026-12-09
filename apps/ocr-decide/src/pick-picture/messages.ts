import { Schema } from "effect";
import { UiSchema } from "effect/ui";

import { PictureSchema } from "#/extraction/index.ts";

/**
 * @hime5 ocr-decide.pick-picture.message
 * @stability experimental
 */
export const PicturePickerMessage = UiSchema.TaggedEnum({
  ChoseFiles: { files: Schema.Array(Schema.instanceOf(File)) },
  ClickedSample: { name: Schema.String },
  LoadedPicture: { picture: PictureSchema },
  FailedLoadPicture: { name: Schema.String },
});

/**
 * @hime5 ocr-decide.pick-picture.events
 * @stability experimental
 */
export const PicturePickerEvents = UiSchema.TaggedEnum({
  ChangedPicture: { picture: Schema.Option(PictureSchema) },
});

/**
 * @hime5 ocr-decide.pick-picture.status
 * @stability experimental
 */
export const PicturePickerStatus = UiSchema.TaggedEnum({
  None: {},
  Loading: { name: Schema.String },
  Failed: { name: Schema.String },
  Ready: { name: Schema.String },
});
