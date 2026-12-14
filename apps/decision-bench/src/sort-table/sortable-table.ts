import {
  Button,
  Icon,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableRowHead,
} from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { LocalizedText } from "@masseater.dev/plover";
import { Array as Arr, pipe } from "effect";
import type { Html } from "effect/ui/html";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide";

import { ModelName } from "#/benchmark/index.ts";
import { LABEL_ID, directionOf, sortRows } from "#/sort-table/sorting.ts";
import type { SortState, SortDirection, TableColumn } from "#/sort-table/sorting.ts";

/** @hime5 decision-bench.sortable-table.aria-sort */
const ARIA_SORT = { asc: "ascending", desc: "descending", none: "none" } as const;

/** @hime5 decision-bench.sortable-table.icons */
const ICONS = { asc: ArrowUp, desc: ArrowDown, none: ArrowUpDown } as const;

/** @stability experimental */
export type SortableTableOptions<Msg, Row> = Readonly<{
  html: Html.H<Msg>;
  id: string;
  caption: LocalizedText;
  label: LocalizedText;
  rows: readonly Row[];
  keyOf: (row: Row) => string;
  labelOf: (row: Row) => LocalizedText;
  colorOf: (row: Row) => string;
  columns: readonly TableColumn<Row>[];
  sort: SortState;
  onSort: (column: string) => Msg;
}>;

const sortButton = <Msg>({
  html,
  text,
  direction,
  onPress,
}: Readonly<{
  html: Html.H<Msg>;
  text: LocalizedText;
  direction: SortDirection;
  onPress: Msg;
}>): HtmlElement<Msg, "button"> =>
  Button({ html, variant: "ghost", size: "xs", onPress }).children(
    text,
    Icon({ html, node: ICONS[direction] }),
  );

const columnHead = <Msg, Row>({
  options,
  column,
}: Readonly<{ options: SortableTableOptions<Msg, Row>; column: TableColumn<Row> }>): HtmlElement<
  Msg,
  "th"
> => {
  const { html, sort, onSort } = options;
  const direction = directionOf({ sort, column: column.id });
  const button = sortButton({ html, text: column.header, direction, onPress: onSort(column.id) });
  return TableHead({ html })
    .key(column.id)
    .class("text-end")
    .attr("aria-sort", ARIA_SORT[direction])
    .children(button);
};

const headerRow = <Msg, Row>(options: SortableTableOptions<Msg, Row>): HtmlElement<Msg, "tr"> => {
  const { html, label, columns, sort, onSort } = options;
  const direction = directionOf({ sort, column: LABEL_ID });
  const button = sortButton({ html, text: label, direction, onPress: onSort(LABEL_ID) });
  const labelHead = TableHead({ html }).attr("aria-sort", ARIA_SORT[direction]).children(button);
  const heads = pipe(
    columns,
    Arr.map((column) => columnHead({ options, column })),
  );
  return TableRow(html).children(labelHead, ...heads);
};

const cellOf = <Msg, Row>({
  html,
  column,
  row,
}: Readonly<{ html: Html.H<Msg>; column: TableColumn<Row>; row: Row }>): HtmlElement<Msg, "td"> =>
  TableCell(html).key(column.id).class("text-end tabular-nums").children(column.display(row));

const bodyRow = <Msg, Row>({
  options,
  row,
}: Readonly<{ options: SortableTableOptions<Msg, Row>; row: Row }>): HtmlElement<Msg, "tr"> => {
  const { html, columns } = options;
  const name = ModelName({ html, color: options.colorOf(row), label: options.labelOf(row) });
  const cells = pipe(
    columns,
    Arr.map((column) => cellOf({ html, column, row })),
  );
  return TableRow(html)
    .key(options.keyOf(row))
    .children(TableRowHead(html).children(name), ...cells);
};

/** @stability experimental */
export const SortableTable = <Msg, Row>(
  options: SortableTableOptions<Msg, Row>,
): HtmlElement<Msg, "section"> => {
  const { html, id, caption, rows, sort, columns, labelOf } = options;
  const captionId = `${id}-caption`;
  const bodyRows = pipe(
    sortRows({ rows, sort, columns, labelOf }),
    Arr.map((row) => bodyRow({ options, row })),
  );
  return Table({
    html,
    labelledBy: captionId,
    children: [
      TableCaption(html).class("mt-0 mb-2 caption-top text-start").id(captionId).children(caption),
      TableHeader(html).children(headerRow(options)),
      TableBody(html).children(bodyRows),
    ],
  });
};
