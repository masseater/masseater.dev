import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { LocalizedText } from "@masseater.dev/plover";
import type { Html } from "effect/ui/html";

/** @stability experimental */
export const RowList = <Msg>({
  html,
  label,
}: Readonly<{ html: Html.H<Msg>; label: LocalizedText }>): HtmlElement<Msg, "ul"> =>
  html.ul.class("divide-border min-w-0 divide-y").attrs({ "aria-label": label, role: "list" });
