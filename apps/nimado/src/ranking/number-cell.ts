import type { Platform } from "@masseater.dev/nimado";
import { TableCell, Text, Visible } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import type { Html } from "effect/ui/html";

/** @stability experimental */
export type GapTone = typeof Platform.Type;

/** @stability experimental */
export const NumberCell = <Msg>({
  html,
  full,
  compact,
  tone,
}: Readonly<{
  html: Html.H<Msg>;
  full: string;
  compact: string;
  tone?: GapTone | undefined;
}>): HtmlElement<Msg, "td"> =>
  Text(TableCell(html, { numeric: true }), { tone }).children(
    Visible(html.span, { until: "sm" }).children(compact),
    Visible(html.span, { from: "sm" }).children(full),
  );
