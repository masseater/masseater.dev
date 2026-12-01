import { mountPage } from "@masseater.dev/plover";
import type { Pages as PagesOf, PageView as ViewOf } from "@masseater.dev/plover";

import { AppRoute } from "#/shared/routes/index.ts";
import type { AppRouteType } from "#/shared/routes/index.ts";

import type { AppMsg } from "./app-message.ts";

/** @stability experimental */
export type PageView = ViewOf<AppMsg>;

/** @stability experimental */
export type Pages<Key extends AppRouteType["_tag"]> = PagesOf<AppRouteType, AppMsg, Key>;

/** @stability experimental */
export const mount = mountPage(AppRoute);
