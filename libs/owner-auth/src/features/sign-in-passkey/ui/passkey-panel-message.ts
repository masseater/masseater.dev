import { Schema } from "effect";
import { UiSchema } from "effect/ui";

export const PasskeyKind = Schema.Literals(["register", "sign-in"]);

/** @stability experimental */
export const PasskeyPanelMessage = UiSchema.TaggedEnum({
  ClickedStart: {},
  SucceededStartPasskey: {},
  FailedStartPasskey: {},
});
