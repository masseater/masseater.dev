import { Grid, Split } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import type { Html } from "effect/ui/html";

import { messages } from "#/config/index.ts";
import { moneyLine, signedYen, yen } from "#/money/index.ts";
import type { OverviewValue } from "#/money/index.ts";
import { Stat } from "#/ui/index.ts";

import { MonthlyCard } from "./monthly-card.ts";
import { SheetCard } from "./sheet-card.ts";

/** @stability experimental */
export const MoneyStats = <Msg>({
  html,
  overview,
}: Readonly<{ html: Html.H<Msg>; overview: OverviewValue }>): HtmlElement<Msg, "div"> => {
  const { flow, sheet } = overview;
  const cash = moneyLine(messages.text("moneySummaryCash"), yen(sheet.left.currentAssets));
  return Grid(html.div, { gap: "lg", min: "sm" }).children(
    Stat({
      html,
      label: messages.text("moneySummaryIncome"),
      tone: "income",
      value: yen(flow.income),
    }),
    Stat({
      html,
      label: messages.text("moneySummaryExpense"),
      tone: "expense",
      value: yen(flow.expense),
    }),
    Stat({
      html,
      label: messages.text("moneySummaryBalance"),
      note: [cash],
      value: signedYen(flow.income - flow.expense),
    }),
  );
};

/** @stability experimental */
export const MoneyCharts = <Msg>({
  html,
  overview,
}: Readonly<{ html: Html.H<Msg>; overview: OverviewValue }>): HtmlElement<Msg, "div"> => {
  const monthly = MonthlyCard({ html, months: overview.months });
  const sheet = SheetCard({ html, asOf: overview.asOf, sheet: overview.sheet });
  return Split(html.div, { gap: "lg", side: "end", width: "lg" }).children(monthly, sheet);
};
