import { OwnerScreen } from "@masseater.dev/owner-auth/ui";
import { routed } from "@masseater.dev/plover";

import { CONSENT_SCOPE, SITE_NAME } from "#/shared/config/index.ts";
import { AppRoute } from "#/shared/routes/index.ts";

const SCREENS = { signInTitle: SITE_NAME, registerTitle: SITE_NAME, scope: CONSENT_SCOPE };

/** @stability experimental */
export const App = routed(AppRoute, (html, route) =>
  html.main
    .class("mx-auto flex min-h-svh max-w-sm flex-col justify-center gap-6 p-6")
    .children(OwnerScreen(html, route, SCREENS)),
);
