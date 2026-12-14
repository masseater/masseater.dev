import type { LocalizedText } from "@masseater.dev/plover";
import {
  TABLE_BODY_CLASS,
  TABLE_CAPTION_CLASS,
  TABLE_CELL_CLASS,
  TABLE_CLASS,
  TABLE_CONTAINER_CLASS,
  TABLE_HEADER_CLASS,
  TABLE_ROW_CLASS,
  tableHeadVariants,
} from "@r_masseater/react-ui/table-class";
import type { TableHeadVariant } from "@r_masseater/react-ui/table-class";
import { Array as Arr, pipe } from "effect";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

import type { HtmlElement } from "#/element-types.ts";

/** @hime5 effect-ui.table.focusable */
const FOCUSABLE = "0";

/**
 * @stability experimental
 * @hime5 effect-ui.ui.table.table-label
 */
export type TableLabel =
  | Readonly<{ label: LocalizedText; labelledBy?: never }>
  | Readonly<{ labelledBy: string; label?: never }>;

/** @stability experimental */
export type TableOptions<Msg> = TableLabel &
  Readonly<{
    html: Html.H<Msg>;
    containerClass?: string;
    children: View.Children<Msg, never>;
  }>;

/** @stability experimental */
export const Table = <Msg>({
  html,
  label,
  labelledBy,
  containerClass,
  children,
}: TableOptions<Msg>): HtmlElement<Msg, "section"> =>
  html.section
    .class(TABLE_CONTAINER_CLASS, containerClass)
    .attrs({
      "data-slot": "table-container",
      "aria-label": label,
      "aria-labelledby": labelledBy,
      tabindex: FOCUSABLE,
    })
    .children(html.table.class(TABLE_CLASS).attr("data-slot", "table").children(children));

/** @stability experimental */
export const TableHeader = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "thead"> =>
  html.thead.class(TABLE_HEADER_CLASS).attr("data-slot", "table-header");

/** @stability experimental */
export const TableBody = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "tbody"> =>
  html.tbody.class(TABLE_BODY_CLASS).attr("data-slot", "table-body");

/** @stability experimental */
export const TableRow = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "tr"> =>
  html.tr.class(TABLE_ROW_CLASS).attr("data-slot", "table-row");

/** @stability experimental */
export const TableHead = <Msg>({
  html,
  variant,
}: Readonly<{ html: Html.H<Msg>; variant?: TableHeadVariant | undefined }>): HtmlElement<
  Msg,
  "th"
> =>
  html.th.class(tableHeadVariants({ variant })).attrs({ "data-slot": "table-head", scope: "col" });

/** @stability experimental */
export const TableRowHead = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "th"> =>
  html.th
    .class(TABLE_CELL_CLASS, "text-start font-normal")
    .attrs({ "data-slot": "table-row-head", scope: "row" });

/** @stability experimental */
export const TableCell = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "td"> =>
  html.td.class(TABLE_CELL_CLASS).attr("data-slot", "table-cell");

/** @stability experimental */
export const TableCaption = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "caption"> =>
  html.caption.class(TABLE_CAPTION_CLASS).attr("data-slot", "table-caption");

/**
 * @stability experimental
 * @hime5 effect-ui.ui.table.column-heading
 */
export type ColumnHeading = Readonly<{ key?: string; label: LocalizedText; className?: string }>;

/** @stability experimental */
export const ColumnHeadings = <Msg>({
  html,
  columns,
  variant,
}: Readonly<{
  html: Html.H<Msg>;
  columns: readonly ColumnHeading[];
  variant?: TableHeadVariant;
}>): HtmlElement<Msg, "thead"> => {
  const heads = pipe(
    columns,
    Arr.map(({ key, label, className }) =>
      TableHead({ html, variant })
        .key(key ?? label)
        .class(className)
        .children(label),
    ),
  );
  return TableHeader(html).children(TableRow(html).children(heads));
};
