import { Schema } from "effect";
import { Html } from "effect/ui/html";

import { AppRoute } from "#/shared/routes/index.ts";

import { SiteFooter, SiteHeader } from "./site-header.ts";

const SKIP_TO_CONTENT = "本文へ移動";

const SKIP =
  "bg-primary text-primary-foreground sr-only z-20 rounded-full px-4 py-2 font-bold focus:not-sr-only focus:fixed focus:top-3 focus:left-4";

/** @stability experimental */
export const SiteShell = Html.component({
  name: "SiteShell",
  props: Schema.Struct({ route: AppRoute }),
  model: Schema.Struct({}),
  message: Schema.Never,
  slots: ["page"],
}).make({
  init: () => ({}),
  update: (step) => step.model,
  view: (html) =>
    html.div.children(
      html.a.class(SKIP).attr("href", "#content").children(SKIP_TO_CONTENT),
      SiteHeader(html, html.props.route),
      html.main
        .class("mx-auto max-w-6xl px-4 py-8 outline-hidden")
        .attrs({ id: "content", tabindex: "-1" })
        .children(html.slots.page),
      SiteFooter(html),
    ),
});
