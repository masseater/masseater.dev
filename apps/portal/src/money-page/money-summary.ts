import type { HtmlElement } from "@masseater.dev/effect-ui";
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
  return html.div.class("grid min-w-0 gap-5 md:grid-cols-3").children(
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
  return html.div
    .class("grid min-w-0 gap-5 xl:grid-cols-5")
    .children(
      html.div.class("min-w-0 xl:col-span-3").children(monthly),
      html.div.class("min-w-0 xl:col-span-2").children(sheet),
    );
};
