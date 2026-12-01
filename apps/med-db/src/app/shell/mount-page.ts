import type { Router, View } from "@effect/ui";
import type { Html } from "@effect/ui/html";
import type { Remote } from "@masseater.dev/plover/register";

import { AppRoute } from "#/shared/routes/index.ts";
import type { AppRouteType } from "#/shared/routes/index.ts";

import type { AppMsg } from "./app-message.ts";

/** @stability experimental */
export type PageView = View.Input<AppMsg, Remote | Router.Services>;

/** @stability experimental */
export type Pages<Key extends AppRouteType["_tag"]> = {
  readonly [Name in Key]: (route: Extract<AppRouteType, Readonly<{ _tag: Name }>>) => PageView;
};

/** @stability experimental */
export const mount =
  <Route extends AppRouteType>(
    html: Html.H<AppMsg>,
    page: (
      html: Html.H<AppMsg>,
      options: Readonly<{ key: string; props: Readonly<{ route: Route }> }>,
    ) => PageView,
  ) =>
  (route: Route): PageView =>
    page(html, { key: AppRoute.printPath(route), props: { route } });
