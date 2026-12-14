import { verbatim } from "@masseater.dev/plover";
import type { LocalizedText, PageHead } from "@masseater.dev/plover";
import { Option } from "effect";

import { SITE_NAME, messages } from "#/config/index.ts";
import type { AppRouteValue } from "#/routes/index.ts";

import { titleOf } from "./shell/index.ts";

/** @stability experimental */
export const described =
  (description: (catalog: typeof messages) => LocalizedText) =>
  (route: AppRouteValue): PageHead => ({
    title: Option.getOrElse(titleOf(route), () => verbatim(SITE_NAME)),
    description: description(messages),
  });
