import { Stack } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import type { Html } from "effect/ui/html";

import type { PaneName } from "./playground-mount.ts";

/** @stability experimental */
export const Pane = <Msg>({
  html,
  name,
}: Readonly<{ html: Html.H<Msg>; name: PaneName }>): HtmlElement<Msg, "div"> =>
  Stack(html.div, { gap: "none" }).attr("data-pane", name);
