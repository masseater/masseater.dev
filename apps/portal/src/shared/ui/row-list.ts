import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";

/** @stability experimental */
export const RowList = <Msg>({
  html,
  label,
}: Readonly<{ html: Html.H<Msg>; label: string }>): HtmlElement<Msg, "ul"> =>
  html.ul.class("divide-border min-w-0 divide-y").attrs({ "aria-label": label, role: "list" });
