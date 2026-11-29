import type { Html } from "@effect/ui/html";
import { routedSite } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";

import { RegisterPage } from "#/pages/admin-register/index.ts";
import { SignInPage } from "#/pages/admin-sign-in/index.ts";
import { ConsentPage } from "#/pages/mcp-consent/index.ts";
import { NotFoundPage } from "#/pages/not-found/index.ts";
import { AppRoute } from "#/shared/routes/index.ts";
import type { AppRouteType } from "#/shared/routes/index.ts";

import { HomeLink } from "./admin/site-logo.ts";
import { headOf } from "./head.ts";

const header = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "header"> =>
  html.header
    .class("border-b")
    .children(html.div.class("mx-auto max-w-6xl px-4 py-3").children(HomeLink(html)));

const main = <Msg>(html: Html.H<Msg>, route: AppRouteType): HtmlElement<Msg, "main"> =>
  html.main.class("mx-auto max-w-6xl px-4 py-8").children(
    html.div.class("max-w-sm").children(
      AppRoute.match(route, {
        AdminSignIn: () => [SignInPage(html)],
        AdminRegister: () => [RegisterPage(html)],
        Consent: (consent) => ConsentPage({ html, route: consent }),
        NotFound: () => [NotFoundPage(html)],
      }),
    ),
  );

/** @stability experimental */
export const App = routedSite({
  routes: AppRoute,
  head: headOf,
  page: (html, route) => html.div.children(header(html), main(html, route)),
});
