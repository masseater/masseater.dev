import { WikiLayout } from "@masseater.dev/sloppedia";
import { Schema } from "effect";
import { Html } from "effect/ui/html";

import { articleTimes } from "#/pages/wiki/index.ts";
import { AppRoute } from "#/shared/config/index.ts";
import { wiki } from "#/shared/wiki/index.ts";

/** @stability experimental */
export const WikiShell = Html.component({
  name: "WikiShell",
  props: Schema.Struct({ route: AppRoute }),
  model: Schema.Struct({}),
  message: Schema.Never,
  slots: ["page"],
}).make({
  init: () => ({}),
  update: (step) => step.model,
  head: ({ props }) =>
    AppRoute.match(props.route, {
      Article: ({ params }) => articleTimes(params.slug),
      Main: () => [],
      Categories: () => [],
      Unknown: () => [],
    }),
  view: (html) => WikiLayout({ html, config: wiki, children: [html.slots.page] }),
});
