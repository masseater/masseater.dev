import { UiSchema } from "@effect/ui";

import { AppRoute } from "#/shared/routes/index.ts";

/** @stability experimental */
export const AppMessage = UiSchema.TaggedEnum({ ChangedRoute: { route: AppRoute } });

/** @stability experimental */
export type AppMsg = typeof AppMessage.Type;
