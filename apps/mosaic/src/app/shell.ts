import { layout } from "@masseater.dev/plover";

import { AppRoute } from "#/shared/config/index.ts";

import { cardOf } from "./head.ts";

/** @stability experimental */
export const MosaicShell = layout(AppRoute, {
  name: "MosaicShell",
  head: cardOf,
  view: (_html, page) => page,
});
