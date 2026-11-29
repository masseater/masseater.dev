import { routedSite } from "@masseater.dev/effect-ui";

import { ConsentPage } from "#/pages/consent/index.ts";
import { NotFoundPage } from "#/pages/not-found/index.ts";
import { RegisterPage } from "#/pages/register/index.ts";
import { SignInPage } from "#/pages/sign-in/index.ts";
import { AppRoute } from "#/shared/routes/index.ts";

import { headOf } from "./head.ts";

/** @stability experimental */
export const App = routedSite({
  routes: AppRoute,
  head: headOf,
  page: (html, route) =>
    html.main.class("mx-auto flex min-h-svh max-w-sm flex-col justify-center gap-6 p-6").children(
      AppRoute.match(route, {
        SignIn: () => [SignInPage(html)],
        Register: () => [RegisterPage(html)],
        Consent: (consent) => ConsentPage({ html, route: consent }),
        NotFound: () => [NotFoundPage(html)],
      }),
    ),
});
