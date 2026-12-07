import { Schema } from "effect";
import { Html } from "effect/ui/html";

const ABOUT = "plover-todo prerendered at build time";

/** @stability experimental */
export const AboutPage = Html.component({
  name: "AboutPage",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: (step) => step.model,
  view: (html) => html.main.children(html.h1.attr("id", "about").children(ABOUT)),
});
