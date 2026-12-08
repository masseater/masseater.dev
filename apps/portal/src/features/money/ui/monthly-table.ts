import {
  ColumnHeadings,
  Table,
  TableBody,
  TableCell,
  TableRow,
  TableRowHead,
} from "@masseater.dev/effect-ui";
import type { ColumnHeading, HtmlElement } from "@masseater.dev/effect-ui";
import { Array as Arr, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { SIGNED_YEN, YEN } from "#/shared/money/index.ts";
import type { MonthTotalValue } from "#/shared/money/index.ts";

/** @hime5 portal.monthly-table.text */
const TEXT = {
  open: "表で見る",
  table: "月ごとの収支",
  income: "収入",
  expense: "支出",
  balance: "収支",
} as const;

/** @hime5 portal.monthly-table.columns */
const COLUMNS: readonly ColumnHeading[] = [
  { label: "月" },
  { label: TEXT.income, className: "text-right" },
  { label: TEXT.expense, className: "text-right" },
  { label: TEXT.balance, className: "text-right" },
];

const MonthRow = <Msg>({
  html,
  month,
}: Readonly<{ html: Html.H<Msg>; month: MonthTotalValue }>): HtmlElement<Msg, "tr"> =>
  TableRow(html)
    .key(month.month)
    .children(
      TableRowHead(html).class("tabular-nums").children(month.month),
      TableCell(html).class("text-right tabular-nums").children(YEN.format(month.income)),
      TableCell(html).class("text-right tabular-nums").children(YEN.format(month.expense)),
      TableCell(html).class("text-right tabular-nums").children(SIGNED_YEN.format(month.balance)),
    );

const monthRows = <Msg>({
  html,
  months,
}: Readonly<{
  html: Html.H<Msg>;
  months: readonly MonthTotalValue[];
}>): readonly HtmlElement<Msg, "tr">[] =>
  pipe(
    months,
    Arr.map((month) => MonthRow({ html, month })),
  );

/** @stability experimental */
export const MonthlyTable = <Msg>({
  html,
  months,
}: Readonly<{
  html: Html.H<Msg>;
  months: readonly MonthTotalValue[];
}>): HtmlElement<Msg, "details"> => {
  const body = TableBody(html).children(monthRows({ html, months }));
  return html.details.class("group").children(
    html.summary
      .class("text-link cursor-pointer text-sm underline underline-offset-3 group-open:mb-3")
      .children(TEXT.open),
    Table({
      html,
      label: TEXT.table,
      children: [ColumnHeadings({ html, columns: COLUMNS }), body],
    }),
  );
};
