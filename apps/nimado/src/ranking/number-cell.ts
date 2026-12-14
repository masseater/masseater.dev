import { TableCell, Text, Visible } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import type { Html } from "effect/ui/html";

/**
 * @hime5 nimado.number-cell.gap-tone
 * @stability experimental
 */
export type GapTone = "youtube" | "nico";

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
  tone: GapTone | undefined;
}>): HtmlElement<Msg, "td"> =>
  Text(TableCell(html, { numeric: true }), { tone }).children(
    Visible(html.span, { until: "sm" }).children(compact),
    Visible(html.span, { from: "sm" }).children(full),
  );
