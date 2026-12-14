import {
  ColumnHeadings,
  Table,
  TableBody,
  TableCell,
  TableRow,
  TableRowHead,
} from "@masseater.dev/effect-ui";
import type { ColumnHeading, HtmlElement } from "@masseater.dev/effect-ui";
import { verbatim } from "@masseater.dev/plover";
import { Array as Arr, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { messages } from "#/config/index.ts";
import { MONEY_LABELS, signedYen, yen } from "#/money/index.ts";
import type { MonthTotalValue } from "#/money/index.ts";

const columns = (): readonly ColumnHeading[] => [
  { key: "month", label: messages.text("columnMonth") },
  { key: "income", label: MONEY_LABELS.income(), className: "text-end" },
  { key: "expense", label: MONEY_LABELS.expense(), className: "text-end" },
  { key: "balance", label: MONEY_LABELS.balance(), className: "text-end" },
];

const MonthRow = <Msg>({
  html,
  month,
}: Readonly<{ html: Html.H<Msg>; month: MonthTotalValue }>): HtmlElement<Msg, "tr"> =>
  TableRow(html)
    .key(month.month)
    .children(
      TableRowHead(html).class("tabular-nums").children(verbatim(month.month)),
      TableCell(html).class("text-end tabular-nums").children(yen(month.income)),
      TableCell(html).class("text-end tabular-nums").children(yen(month.expense)),
      TableCell(html).class("text-end tabular-nums").children(signedYen(month.balance)),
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
  const headings = ColumnHeadings({ html, columns: columns() });
  return html.details.class("group").children(
    html.summary
      .class("text-link cursor-pointer text-sm underline underline-offset-3 group-open:mb-3")
      .children(messages.text("monthlyTableOpen")),
    Table({
      html,
      label: messages.text("monthlyTableTable"),
      children: [headings, body],
    }),
  );
};
