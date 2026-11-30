import { UiSchema } from "@effect/ui";
import { Schema } from "effect";

import { AppRoute } from "#/shared/routes/index.ts";

/** @stability experimental */
export const ShellMessage = UiSchema.TaggedEnum({
  ChangedRoute: { route: AppRoute },
  ChangedDesktop: { desktop: Schema.Boolean },
  RestoredSidebar: { open: Schema.Boolean, width: Schema.Finite },
  RequestedToggleSidebar: {},
  ResizedSidebar: { width: Schema.Finite },
  RequestedCloseMenu: {},
  RequestedOpenTip: { label: Schema.String },
  RequestedCloseTip: { label: Schema.String },
});

/** @stability experimental */
export type ShellMessageValue = typeof ShellMessage.Type;
