import type { Html } from "@effect/ui/html";
import { OwnerScreen } from "@masseater.dev/owner-auth/ui";
import type { OwnerScreenRoute } from "@masseater.dev/owner-auth/ui";

import { CONSENT_SCOPE } from "#/shared/config/index.ts";
import { AppRoute } from "#/shared/routes/index.ts";
import type { AppRouteType } from "#/shared/routes/index.ts";
import { Missing } from "#/shared/ui/index.ts";

import type { AppMsg } from "./app-message.ts";
import { catalogPages } from "./catalog-pages.ts";
import { detailPages } from "./detail-pages.ts";
import type { PageView } from "./mount-page.ts";

const SCREENS = {
  signInTitle: "管理者ログイン",
  registerTitle: "管理者の登録",
  scope: CONSENT_SCOPE,
};

const owner =
  (html: Html.H<AppMsg>) =>
  (route: OwnerScreenRoute): PageView =>
    html.div.class("max-w-sm").children(OwnerScreen(html, route, SCREENS));

/** @stability experimental */
export const pageOf = (html: Html.H<AppMsg>, route: AppRouteType): PageView =>
  AppRoute.match(route, {
    ...catalogPages(html),
    ...detailPages(html),
    SignIn: owner(html),
    Register: owner(html),
    Consent: owner(html),
    NotFound: () => Missing(html),
    Unknown: () => Missing(html),
  });
