import { verbatim } from "@r_masseater/plover";
import type { pages } from "@r_masseater/plover";
import { Option } from "effect";

import { SITE_NAME, messages } from "#/config/index.ts";
import type { AppRouteValue } from "#/routes/index.ts";

import { titleOf } from "./shell/index.ts";

type LocalizedText = ReturnType<typeof verbatim>;

type PageHead = ReturnType<ReturnType<typeof pages>["headOf"]>;

/** @stability experimental */
export const described =
  (description: (catalog: typeof messages) => LocalizedText) =>
  (route: AppRouteValue): PageHead => ({
    title: Option.getOrElse(titleOf(route), () => verbatim(SITE_NAME)),
    description: description(messages),
  });
