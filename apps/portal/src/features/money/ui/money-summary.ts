import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { Html } from "effect/ui/html";

import { SIGNED_YEN, YEN } from "#/shared/money/index.ts";
import type { OverviewValue } from "#/shared/money/index.ts";
import { Stat } from "#/shared/ui/index.ts";

import { MonthlyCard } from "./monthly-card.ts";
import { SheetCard } from "./sheet-card.ts";

/** @hime5 portal.money-summary.text */
const TEXT = {
  income: "収入総額",
  expense: "支出総額",
  balance: "収支",
  cash: "流動資産",
} as const;

/** @stability experimental */
export const MoneyStats = <Msg>({
  html,
  overview,
}: Readonly<{ html: Html.H<Msg>; overview: OverviewValue }>): HtmlElement<Msg, "div"> => {
  const { flow, sheet } = overview;
  return html.div.class("grid min-w-0 gap-5 md:grid-cols-3").children(
    Stat({ html, label: TEXT.income, tone: "income", value: YEN.format(flow.income) }),
    Stat({ html, label: TEXT.expense, tone: "expense", value: YEN.format(flow.expense) }),
    Stat({
      html,
      label: TEXT.balance,
      note: [`${TEXT.cash} ${YEN.format(sheet.left.currentAssets)}`],
      value: SIGNED_YEN.format(flow.income - flow.expense),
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
