import type { Html } from "@effect/ui/html";

import { AppRoute } from "#/shared/routes/index.ts";
import type { AppRouteType } from "#/shared/routes/index.ts";
import { Missing } from "#/shared/ui/index.ts";

import type { AppMsg } from "./app-message.ts";
import { catalogPages } from "./catalog-pages.ts";
import { detailPages } from "./detail-pages.ts";
import type { PageView } from "./mount-page.ts";

/** @stability experimental */
export const pageOf = (html: Html.H<AppMsg>, route: AppRouteType): PageView =>
  AppRoute.match(route, {
    ...catalogPages(html),
    ...detailPages(html),
    NotFound: () => Missing(html),
    Unknown: () => Missing(html),
  });
