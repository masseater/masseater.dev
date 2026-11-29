import { Route } from "@effect/ui";
import { CONSENT_SEARCH } from "@masseater.dev/owner-auth/ui";

import { CONSENT_PATH, SIGN_IN_PATH } from "#/shared/config/index.ts";

/** @stability experimental */
export const AppRoute = Route.union({
  SignIn: Route.make(SIGN_IN_PATH),
  Register: Route.make("/register"),
  Consent: Route.make(CONSENT_PATH, { search: CONSENT_SEARCH }),
  NotFound: Route.make("/*"),
});

/** @stability experimental */
export type AppRouteType = typeof AppRoute.Type;

/** @stability experimental */
export const ConsentRoute = AppRoute.subset(["Consent"]);
