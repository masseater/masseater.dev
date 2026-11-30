import type { Router, View } from "@effect/ui";
import type { Html } from "@effect/ui/html";
import type { Remote } from "@masseater.dev/plover/register";

import { AppRoute } from "#/shared/routes/index.ts";
import type { AppRouteValue } from "#/shared/routes/index.ts";

import type { ShellMessageValue } from "./shell-message.ts";

/** @stability experimental */
export type PageNeeds = Remote | Router.Services;

/** @stability experimental */
export type PageView = View.Content<ShellMessageValue, PageNeeds>;

type Tag = AppRouteValue["_tag"];

type RouteOf<Key extends Tag> = Extract<AppRouteValue, Readonly<{ _tag: Key }>>;

/** @stability experimental */
export type Pages<Key extends Tag> = { readonly [Name in Key]: (route: RouteOf<Name>) => PageView };

type Page<Route> = (
  html: Html.H<ShellMessageValue>,
  options: Readonly<{ key: string; props: Readonly<{ route: Route }> }>,
) => PageView;

/** @stability experimental */
export const mount =
  <Route extends AppRouteValue>(html: Html.H<ShellMessageValue>, page: Page<Route>) =>
  (route: Route): PageView =>
    page(html, { key: AppRoute.printPath(route), props: { route } });
