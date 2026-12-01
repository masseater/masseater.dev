import { mountPage } from "@masseater.dev/plover";
import type { Pages as PagesOf, PageView as ViewOf } from "@masseater.dev/plover";

import { AppRoute } from "#/shared/routes/index.ts";
import type { AppRouteValue } from "#/shared/routes/index.ts";

import type { ShellMessageValue } from "./shell-message.ts";

/** @stability experimental */
export type { PageNeeds } from "@masseater.dev/plover";

/** @stability experimental */
export type PageView = ViewOf<ShellMessageValue>;

/** @stability experimental */
export type Pages<Key extends AppRouteValue["_tag"]> = PagesOf<
  AppRouteValue,
  ShellMessageValue,
  Key
>;

/** @stability experimental */
export const mount = mountPage(AppRoute);
