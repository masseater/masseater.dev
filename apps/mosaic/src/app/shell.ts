import { Schema } from "effect";
import { Html } from "effect/ui/html";

import { AppRoute } from "#/shared/config/index.ts";

import { cardOf } from "./head.ts";

/** @stability experimental */
export const MosaicShell = Html.component({
  name: "MosaicShell",
  props: Schema.Struct({ route: AppRoute }),
  model: Schema.Struct({}),
  message: Schema.Never,
  slots: ["page"],
}).make({
  init: () => ({}),
  update: (step) => step.model,
  head: ({ props }) => cardOf(props.route),
  view: (html) => html.slots.page,
});
