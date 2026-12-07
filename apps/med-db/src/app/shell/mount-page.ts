import { mountPage } from "@masseater.dev/plover";
import type { Pages as PagesOf, PageView as ViewOf } from "@masseater.dev/plover";

import { AppRoute } from "#/shared/routes/index.ts";
import type { AppRouteType } from "#/shared/routes/index.ts";

/** @stability experimental */
export type PageView = ViewOf<never>;

/** @stability experimental */
export type Pages<Key extends AppRouteType["_tag"]> = PagesOf<AppRouteType, never, Key>;

/** @stability experimental */
export const mount = mountPage(AppRoute);
