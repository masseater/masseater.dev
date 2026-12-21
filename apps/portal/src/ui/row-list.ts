import type { LocalizedText } from "@r_masseater/plover";
import { List } from "@r_masseater/plover/ui";
import type { HtmlElement } from "@r_masseater/plover/ui";
import type { Html } from "effect/ui/html";

/** @stability experimental */
export const RowList = <Msg>({
  html,
  label,
}: Readonly<{ html: Html.H<Msg>; label: LocalizedText }>): HtmlElement<Msg, "ul"> =>
  List(html.ul, { divided: true }).attrs({ "aria-label": label, role: "list" });
