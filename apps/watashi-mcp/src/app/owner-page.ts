import { OwnerScreen } from "@masseater.dev/owner-auth/ui";
import { Schema } from "effect";
import { Html } from "effect/ui/html";

import { CONSENT_SCOPE, SITE_NAME } from "#/shared/config/index.ts";
import { AppRoute } from "#/shared/routes/index.ts";

const SCREENS = { signInTitle: SITE_NAME, registerTitle: SITE_NAME, scope: CONSENT_SCOPE };

/** @stability experimental */
export const OwnerPage = Html.component({
  name: "OwnerPage",
  props: Schema.Struct({ route: AppRoute }),
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: (step) => step.model,
  view: (html) =>
    html.main
      .class("mx-auto flex min-h-svh max-w-sm flex-col justify-center gap-6 p-6")
      .children(OwnerScreen(html, html.props.route, SCREENS)),
});
