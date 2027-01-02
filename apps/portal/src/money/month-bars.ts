import type { verbatim } from "@r_masseater/plover";
import { PlotLabel, Series } from "@r_masseater/plover/ui";
import type { Html } from "effect/ui/html";

import { messages } from "#/config/index.ts";
import type { MonthTotalValue } from "#/money/money.ts";
import { monthLabel } from "#/money/month-label.ts";
import { spansOf } from "#/money/month-spans.ts";
import { yen } from "#/money/yen.ts";
import type { LegendItem } from "#/ui/index.ts";

type LocalizedText = ReturnType<typeof verbatim>;

/**
 * @hime5 portal.month-bars.money-labels
 * @stability experimental
 */
export const MONEY_LABELS = {
  income: () => messages.text("income"),
  expense: () => messages.text("expense"),
  balance: () => messages.text("balance"),
} as const;

/** @stability experimental */
export const barLegend = (): readonly LegendItem[] => [
  { key: "income", label: MONEY_LABELS.income(), series: "income", shape: "swatch" },
  { key: "expense", label: MONEY_LABELS.expense(), series: "expense", shape: "swatch" },
];

/** @hime5 portal.month-bars.center-divisor */
const CENTER_DIVISOR = 2;

/** @stability experimental */
export const moneyLine = (label: LocalizedText, amount: LocalizedText): LocalizedText =>
  messages.text("moneyLine", { label, amount });

/** @stability experimental */
export const monthLines = (month: MonthTotalValue): readonly LocalizedText[] => [
  monthLabel(month.month),
  moneyLine(MONEY_LABELS.income(), yen(month.income)),
  moneyLine(MONEY_LABELS.expense(), yen(month.expense)),
];

/** @stability experimental */
export const MonthBars = <Msg>({
  html,
  month,
  center,
  width,
  y,
  label,
}: Readonly<{
  html: Html.H<Msg>;
  month: MonthTotalValue;
  center: number;
  width: number;
  y: (value: number) => number;
  label: Readonly<{ y: number }>;
}>): Html.SvgElement<Msg, never, SVGGElement, "g"> => {
  const left = String(center - width / CENTER_DIVISOR);
  const spans = spansOf(month);
  const income = Series(html.rect, { series: "income" }).attrs({
    x: left,
    y: String(y(spans.income.high)),
    width: String(width),
    height: String(y(spans.income.low) - y(spans.income.high)),
  });
  const expense = Series(html.rect, { series: "expense" }).attrs({
    x: left,
    y: String(y(spans.expense.high)),
    width: String(width),
    height: String(y(spans.expense.low) - y(spans.expense.high)),
  });
  return html.g.key(month.month).children(
    income,
    expense,
    PlotLabel(html.svgText)
      .attrs({ x: String(center), y: String(label.y), "text-anchor": "middle" })
      .children(monthLabel(month.month)),
  );
};
