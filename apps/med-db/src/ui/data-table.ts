import { ColumnHeadings, Table, TableBody, TableCell, TableRow } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { LocalizedText } from "@masseater.dev/plover";
import { Array as Arr, pipe } from "effect";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

/** @hime5 med-db.data-table.cell */
const CELL = {
  default: "px-4 py-3 align-middle",
  count: "text-primary px-4 py-3 align-middle font-bold tabular-nums",
  number: "px-4 py-3 align-middle tabular-nums",
  muted: "text-muted-foreground px-4 py-3 align-middle",
} as const;

/** @stability experimental */
export type CellVariant = keyof typeof CELL;

/** @stability experimental */
export const Cell = <Msg>(html: Html.H<Msg>, variant: CellVariant): HtmlElement<Msg, "td"> =>
  TableCell(html).class(CELL[variant]);

/** @stability experimental */
export type HtmlRow<Msg> = HtmlElement<Msg, "tr">;

/** @stability experimental */
export const Row = <Msg>(html: Html.H<Msg>): HtmlRow<Msg> => TableRow(html);

/** @stability experimental */
export const DataTable = <Msg>(
  html: Html.H<Msg>,
  {
    label,
    headings,
    rows,
  }: Readonly<{
    label: LocalizedText;
    headings: readonly LocalizedText[];
    rows: readonly HtmlElement<Msg, "tr">[];
  }>,
): HtmlElement<Msg, "section"> => {
  const columns = pipe(
    headings,
    Arr.map((heading) => ({ label: heading })),
  );
  const children: View.Children<Msg, never> = [
    ColumnHeadings({ html, columns, variant: "tinted" }),
    TableBody(html).children(rows),
  ];
  return Table({ html, label, containerClass: "bg-card rounded-xl border", children });
};
