import { Schema } from "effect";
import type { Component } from "effect/ui";
import { Html } from "effect/ui/html";

import { SiteStage } from "./site-stage.ts";

/** @stability experimental */
export const siteStageShell = <Route>(
  routes: Schema.Codec<Route, unknown>,
): Component.Mountable<{ readonly route: Route }, never, never, "page"> =>
  Html.component({
    name: "SiteStage",
    props: Schema.Struct({ route: routes }),
    model: Schema.Struct({}),
    message: Schema.Never,
    slots: ["page"],
  }).make({
    init: () => ({}),
    update: (step) => step.model,
    view: (html) => SiteStage({ html, children: [html.slots.page] }),
  });
