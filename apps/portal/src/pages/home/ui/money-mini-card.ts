import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array as Arr, Option, pipe } from "effect";

import { MonthBars, hasMovement, monthLines } from "#/entities/money/index.ts";
import type { MonthTotalValue } from "#/entities/money/index.ts";
import { RECENT_MONTHS } from "#/pages/home/model/recent-months.ts";
import { AppRoute } from "#/shared/routes/index.ts";
import { Card, ChartLegend, ColumnNotes } from "#/shared/ui/index.ts";
import type { LegendItem } from "#/shared/ui/index.ts";

import { LinkedHeader } from "./linked-header.ts";

const TEXT = {
  money: "お金",
  recent: "直近 6 か月",
  openMoney: "お金を開く",
  noMoney: "直近 6 か月の取引はありません",
  income: "収入",
  expense: "支出",
} as const;

const LEGEND: readonly LegendItem[] = [
  { label: TEXT.income, swatch: "bg-income size-3 rounded-xs" },
  { label: TEXT.expense, swatch: "bg-expense size-3 rounded-xs" },
];

const CHART = { width: 320, height: 160, axis: 20, bar: 24 } as const;
const LABEL_BASE = 4;
const LABEL = { y: CHART.height - LABEL_BASE, size: "text-[11px]" } as const;
const NOTES_INSET = "inset-x-0 top-0 bottom-[12.5%]";
const HALF = 2;
const NONE = 0;
const MIN_COLUMNS = 1;

const peakOf = (
  months: readonly MonthTotalValue[],
  pick: (month: MonthTotalValue) => number,
): number => Math.max(NONE, ...pipe(months, Arr.map(pick)));

const scaleOf = (months: readonly MonthTotalValue[]): ((value: number) => number) => {
  const top = peakOf(months, (month) => month.income);
  const bottom = peakOf(months, (month) => month.expense);
  const unit = (CHART.height - CHART.axis) / Math.max(top + bottom, Number.EPSILON);
  return (value) => (top - value) * unit;
};

const MiniSvg = <Msg>({
  html,
  months,
}: Readonly<{
  html: Html.H<Msg>;
  months: readonly MonthTotalValue[];
}>): Html.SvgElement<Msg, never, SVGSVGElement, "svg"> => {
  const y = scaleOf(months);
  const zero = String(y(NONE));
  const step = CHART.width / Math.max(months.length, MIN_COLUMNS);
  const bars = pipe(
    months,
    Arr.map((month, index) =>
      MonthBars({
        html,
        month,
        center: step * index + step / HALF,
        width: CHART.bar,
        y,
        label: LABEL,
      }),
    ),
  );
  const axis = html.line.attrs({
    x1: String(NONE),
    x2: String(CHART.width),
    y1: zero,
    y2: zero,
    stroke: "var(--line-strong)",
  });
  return html.svg
    .class("block h-auto w-full")
    .attrs({ viewBox: `0 0 ${String(CHART.width)} ${String(CHART.height)}`, "aria-hidden": "true" })
    .children(axis, ...bars);
};

const MoneyMiniChart = <Msg>({
  html,
  months,
}: Readonly<{
  html: Html.H<Msg>;
  months: readonly MonthTotalValue[];
}>): HtmlElement<Msg, "div"> => {
  const notes = pipe(
    months,
    Arr.map((month) => ({ key: month.month, lines: monthLines(month) })),
  );
  return html.div
    .class("relative")
    .children(MiniSvg({ html, months }), ColumnNotes({ html, inset: NOTES_INSET, notes }));
};

/** @stability experimental */
export const MoneyMiniCard = <Msg>({
  html,
  months,
}: Readonly<{
  html: Html.H<Msg>;
  months: readonly MonthTotalValue[];
}>): HtmlElement<Msg, "section"> => {
  const recent = pipe(months, Arr.takeRight(RECENT_MONTHS));
  const header = LinkedHeader({
    html,
    title: TEXT.money,
    meta: Option.some(TEXT.recent),
    label: TEXT.openMoney,
    route: AppRoute.Money({ search: {} }),
  });
  if (!hasMovement(recent)) {
    return Card(html).children(
      header,
      html.p.class("text-muted-foreground text-sm").children(TEXT.noMoney),
    );
  }
  return Card(html).children(
    header,
    ChartLegend({ html, items: LEGEND }),
    MoneyMiniChart({ html, months: recent }),
  );
};
