import { routedSite } from "@masseater.dev/effect-ui";
import { OwnerScreen } from "@masseater.dev/owner-auth/ui";

import { CONSENT_SCOPE, SITE_NAME } from "#/shared/config/index.ts";
import { AppRoute } from "#/shared/routes/index.ts";

import { headOf } from "./head.ts";

const SCREENS = { signInTitle: SITE_NAME, registerTitle: SITE_NAME, scope: CONSENT_SCOPE };

/** @stability experimental */
export const App = routedSite({
  routes: AppRoute,
  head: headOf,
  page: (html, route) =>
    html.main
      .class("mx-auto flex min-h-svh max-w-sm flex-col justify-center gap-6 p-6")
      .children(OwnerScreen(html, route, SCREENS)),
});
