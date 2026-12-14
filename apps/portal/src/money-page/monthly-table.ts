import { verbatim } from "@masseater.dev/plover";
import {
  ColumnHeadings,
  Disclosure,
  DisclosureSummary,
  Table,
  TableBody,
  TableCell,
  TableRow,
  TableRowHead,
} from "@masseater.dev/plover/ui";
import type { ColumnHeading, HtmlElement } from "@masseater.dev/plover/ui";
import { Array as Arr, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { messages } from "#/config/index.ts";
import { MONEY_LABELS, signedYen, yen } from "#/money/index.ts";
import type { MonthTotalValue } from "#/money/index.ts";

const columns = (): readonly ColumnHeading[] => [
  { key: "month", label: messages.text("columnMonth") },
  { key: "income", label: MONEY_LABELS.income(), numeric: true },
  { key: "expense", label: MONEY_LABELS.expense(), numeric: true },
  { key: "balance", label: MONEY_LABELS.balance(), numeric: true },
];

const MonthRow = <Msg>({
  html,
  month,
}: Readonly<{ html: Html.H<Msg>; month: MonthTotalValue }>): HtmlElement<Msg, "tr"> =>
  TableRow(html)
    .key(month.month)
    .children(
      TableRowHead(html).children(verbatim(month.month)),
      TableCell(html, { numeric: true }).children(yen(month.income)),
      TableCell(html, { numeric: true }).children(yen(month.expense)),
      TableCell(html, { numeric: true }).children(signedYen(month.balance)),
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
  const headings = ColumnHeadings(html, columns());
  return Disclosure(html).children(
    DisclosureSummary(html).children(messages.text("monthlyTableOpen")),
    Table(html, {
      label: messages.text("monthlyTableTable"),
      children: [headings, body],
    }),
  );
};
