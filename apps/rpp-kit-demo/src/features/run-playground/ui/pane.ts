import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";

import type { PaneName } from "./playground-mount.ts";

/** @stability experimental */
export const Pane = <Msg>({
  html,
  name,
}: Readonly<{ html: Html.H<Msg>; name: PaneName }>): HtmlElement<Msg, "div"> =>
  html.div.attr("data-pane", name).class("h-full min-h-0");
