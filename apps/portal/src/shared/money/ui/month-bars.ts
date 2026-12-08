import type { Html } from "effect/ui/html";

import type { MonthTotalValue } from "#/shared/money/model/money.ts";
import { monthLabel } from "#/shared/money/model/month-label.ts";
import { YEN } from "#/shared/money/model/yen.ts";

/** @hime5 portal.month-bars.text */
const TEXT = { income: "収入", expense: "支出" } as const;

/** @hime5 portal.month-bars.half */
const HALF = 2;

/** @hime5 portal.month-bars.zero */
const ZERO = 0;

export const monthLines = (month: MonthTotalValue): readonly string[] => [
  monthLabel(month.month),
  `${TEXT.income} ${YEN.format(month.income)}`,
  `${TEXT.expense} ${YEN.format(month.expense)}`,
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
  label: Readonly<{ y: number; size: string }>;
}>): Html.SvgElement<Msg, never, SVGGElement, "g"> => {
  const left = String(center - width / HALF);
  const zero = y(ZERO);
  const top = y(month.income);
  const income = html.rect.attrs({
    x: left,
    y: String(top),
    width: String(width),
    height: String(zero - top),
    fill: "var(--income)",
  });
  const expense = html.rect.attrs({
    x: left,
    y: String(zero),
    width: String(width),
    height: String(y(-month.expense) - zero),
    fill: "var(--expense)",
  });
  return html.g.key(month.month).children(
    income,
    expense,
    html.svgText
      .class("fill-muted-foreground", label.size)
      .attrs({ x: String(center), y: String(label.y), "text-anchor": "middle" })
      .children(monthLabel(month.month)),
  );
};
