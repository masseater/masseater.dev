import type { PageHead } from "@masseater.dev/plover";
import { Option } from "effect";

import { SITE_NAME } from "#/shared/config/index.ts";
import { AppRoute } from "#/shared/routes/index.ts";
import type { AppRouteValue } from "#/shared/routes/index.ts";

import { titleOf } from "./shell/crumbs.ts";

/** @stability experimental */
export const described =
  (description: string) =>
  (route: AppRouteValue): PageHead => ({
    title: Option.getOrElse(titleOf(route), () => SITE_NAME),
    description,
  });

/** @stability experimental */
export const keyOf = (route: AppRouteValue): string => AppRoute.printPath(route);
