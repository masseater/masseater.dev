import { Route } from "@effect/ui";
import { CONSENT_SEARCH } from "@masseater.dev/owner-auth/ui";

/** @stability experimental */
export const AppRoute = Route.union({
  AdminSignIn: Route.make("/admin/sign-in"),
  AdminRegister: Route.make("/admin/register"),
  Consent: Route.make("/mcp/consent", { search: CONSENT_SEARCH }),
  NotFound: Route.make("/*"),
});

/** @stability experimental */
export type AppRouteType = typeof AppRoute.Type;

/** @stability experimental */
export const ConsentRoute = AppRoute.subset(["Consent"]);
