import type { LocalizedText } from "@masseater.dev/plover";
import { Split, Stack, Text } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

/** @stability experimental */
export const Row = <Msg>({
  html,
  lead,
  children,
}: Readonly<{
  html: Html.H<Msg>;
  lead: LocalizedText;
  children: View.Children<Msg, never>;
}>): HtmlElement<Msg, "li"> =>
  Split(html.li, { gap: "md", width: "xs" }).children(
    Text(html.div, { size: "sm", quiet: true, numeric: true }).children(lead),
    Stack(html.div, { gap: "xs" }).children(...children),
  );
