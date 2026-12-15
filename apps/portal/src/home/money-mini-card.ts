import { PlotCanvas, PlotFrame, PlotRule, Text } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Array as Arr, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { messages } from "#/config/index.ts";
import { RECENT_MONTHS } from "#/home/recent-months.ts";
import { MONEY_LABELS, MonthBars, hasMovement, monthLines } from "#/money/index.ts";
import type { MonthTotalValue } from "#/money/index.ts";
import { AppRoute } from "#/routes/index.ts";
import { Card, ChartLegend, ColumnNotes } from "#/ui/index.ts";
import type { LegendItem } from "#/ui/index.ts";

import { LinkedHeader } from "./linked-header.ts";

const legend = (): readonly LegendItem[] => [
  { key: "income", label: MONEY_LABELS.income(), series: "income", shape: "swatch" },
  { key: "expense", label: MONEY_LABELS.expense(), series: "expense", shape: "swatch" },
];

/** @hime5 portal.money-mini-card.chart */
const CHART = { width: 320, height: 160, axis: 20, bar: 24 } as const;

/** @hime5 portal.money-mini-card.label-base */
const LABEL_BASE = 4;

/** @hime5 portal.money-mini-card.label */
const LABEL = { y: CHART.height - LABEL_BASE } as const;

/** @hime5 portal.money-mini-card.half */
const HALF = 2;

/** @hime5 portal.money-mini-card.none */
const NONE = 0;

/** @hime5 portal.money-mini-card.min-columns */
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
  const axis = PlotRule(html.line).attrs({
    x1: String(NONE),
    x2: String(CHART.width),
    y1: zero,
    y2: zero,
  });
  return PlotCanvas(html.svg)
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
  return PlotFrame(html.div).children(MiniSvg({ html, months }), ColumnNotes({ html, notes }));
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
    title: messages.text("moneyMiniCardMoney"),
    meta: messages.text("moneyMiniCardRecent"),
    label: messages.text("moneyMiniCardOpenMoney"),
    route: AppRoute.Money({ search: {} }),
  });
  if (!hasMovement(recent)) {
    return Card(html).children(
      header,
      Text(html.p, { size: "sm", quiet: true }).children(messages.text("moneyMiniCardNoMoney")),
    );
  }
  return Card(html).children(
    header,
    ChartLegend({ html, items: legend() }),
    MoneyMiniChart({ html, months: recent }),
  );
};
