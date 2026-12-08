import type { PageHead } from "@masseater.dev/plover";
import { Option } from "effect";

import { SITE_NAME } from "#/config/index.ts";
import type { AppRouteValue } from "#/routes/index.ts";

import { titleOf } from "./shell/index.ts";

/** @stability experimental */
export const described =
  (description: string) =>
  (route: AppRouteValue): PageHead => ({
    title: Option.getOrElse(titleOf(route), () => SITE_NAME),
    description,
  });
