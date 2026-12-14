import type { LocalizedText } from "@masseater.dev/plover";
import { List } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import type { Html } from "effect/ui/html";

/** @stability experimental */
export const RowList = <Msg>({
  html,
  label,
}: Readonly<{ html: Html.H<Msg>; label: LocalizedText }>): HtmlElement<Msg, "ul"> =>
  List(html.ul, { divided: true }).attrs({ "aria-label": label, role: "list" });
