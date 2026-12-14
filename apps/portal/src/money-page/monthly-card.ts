import type { HtmlElement } from "@masseater.dev/effect-ui";
import { formatNumber } from "@masseater.dev/plover";
import type { LocalizedText } from "@masseater.dev/plover";
import { nice, ticks } from "d3-array";
import { Array as Arr, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { messages } from "#/config/index.ts";
import {
  MONEY_LABELS,
  MonthBars,
  moneyLine,
  signedYen,
  hasMovement,
  monthLines,
} from "#/money/index.ts";
import type { MonthTotalValue } from "#/money/index.ts";
import { ChartLegend, ColumnNotes, Section } from "#/ui/index.ts";
import type { ColumnNote, LegendItem } from "#/ui/index.ts";

import { MonthlyTable } from "./monthly-table.ts";

const legend = (): readonly LegendItem[] => [
  { key: "income", label: MONEY_LABELS.income(), swatch: "bg-income size-3 rounded-xs" },
  { key: "expense", label: MONEY_LABELS.expense(), swatch: "bg-expense size-3 rounded-xs" },
  { key: "balance", label: MONEY_LABELS.balance(), swatch: "bg-balance-line h-0.5 w-4" },
];

/** @hime5 portal.monthly-card.width */
const WIDTH = 720;

/** @hime5 portal.monthly-card.height */
const HEIGHT = 320;

/** @hime5 portal.monthly-card.plot */
const PLOT = { top: 12, right: 8, bottom: 28, left: 56 } as const;

/** @hime5 portal.monthly-card.tick-count */
const TICK_COUNT = 5;

/** @hime5 portal.monthly-card.bar-width */
const BAR_WIDTH = 20;

/** @hime5 portal.monthly-card.line-width */
const LINE_WIDTH = 2;

/** @hime5 portal.monthly-card.dot */
const DOT = 3;

/** @hime5 portal.monthly-card.label-gap */
const LABEL_GAP = 8;

/** @hime5 portal.monthly-card.half */
const HALF = 2;

/** @hime5 portal.monthly-card.zero */
const ZERO = 0;

/** @hime5 portal.monthly-card.label */
const LABEL = { y: HEIGHT - LABEL_GAP, size: "text-xs" } as const;

/** @hime5 portal.monthly-card.min-columns */
const MIN_COLUMNS = 1;

/** @hime5 portal.money-page.monthly-card.scale */
type Scale = (value: number) => number;

const shortYen = (amount: number): LocalizedText =>
  formatNumber(amount, { notation: "compact", maximumFractionDigits: 0 });

const linear = ({
  domain,
  range,
}: Readonly<{ domain: readonly [number, number]; range: readonly [number, number] }>): Scale => {
  const [low, high] = domain;
  const [start, end] = range;
  const span = Math.max(high - low, Number.EPSILON);
  return (value) => start + ((value - low) / span) * (end - start);
};

const domainOf = (rows: readonly MonthTotalValue[]): readonly [number, number] => {
  const values = pipe(
    rows,
    Arr.flatMap((row) => [row.income, -row.expense, row.balance]),
  );
  const [low, high] = nice(Math.min(ZERO, ...values), Math.max(ZERO, ...values), TICK_COUNT);
  return [low, high];
};

const noteOf = (row: MonthTotalValue): readonly LocalizedText[] => [
  ...monthLines(row),
  moneyLine(MONEY_LABELS.balance(), signedYen(row.balance)),
];

const gridStroke = (tick: number): string => {
  if (tick === ZERO) {
    return "var(--line-strong)";
  }
  return "var(--border)";
};

/** @hime5 portal.money-page.monthly-card.frame */
type Frame = Readonly<{
  domain: readonly [number, number];
  y: Scale;
  centerOf: (index: number) => number;
}>;

const frameOf = (rows: readonly MonthTotalValue[]): Frame => {
  const domain = domainOf(rows);
  const y = linear({ domain, range: [HEIGHT - PLOT.bottom, PLOT.top] });
  const step = (WIDTH - PLOT.left - PLOT.right) / Math.max(rows.length, MIN_COLUMNS);
  return {
    domain,
    y,
    centerOf: (index) => PLOT.left + step * index + step / HALF,
  };
};

const GridLine = <Msg>({
  html,
  tick,
  frame,
}: Readonly<{ html: Html.H<Msg>; tick: number; frame: Frame }>): Html.SvgElement<
  Msg,
  never,
  SVGGElement,
  "g"
> => {
  const level = String(frame.y(tick));
  return html.g.key(String(tick)).children(
    html.line.attrs({
      x1: String(PLOT.left),
      x2: String(WIDTH - PLOT.right),
      y1: level,
      y2: level,
      stroke: gridStroke(tick),
    }),
    html.svgText
      .class("fill-muted-foreground text-xs tabular-nums")
      .attrs({
        x: String(PLOT.left - LABEL_GAP),
        y: level,
        "text-anchor": "end",
        "dominant-baseline": "middle",
      })
      .children(shortYen(tick)),
  );
};

const gridOf = <Msg>({
  html,
  frame,
}: Readonly<{ html: Html.H<Msg>; frame: Frame }>): readonly Html.SvgElement<
  Msg,
  never,
  SVGGElement,
  "g"
>[] => {
  const [low, high] = frame.domain;
  return pipe(
    ticks(low, high, TICK_COUNT),
    Arr.map((tick) => GridLine({ html, tick, frame })),
  );
};

const BalanceDot = <Msg>({
  html,
  row,
  index,
  frame,
}: Readonly<{
  html: Html.H<Msg>;
  row: MonthTotalValue;
  index: number;
  frame: Frame;
}>): Html.SvgElement<Msg, never, SVGCircleElement, "circle"> =>
  html.circle
    .key(row.month)
    .attr("cx", String(frame.centerOf(index)))
    .attr("cy", String(frame.y(row.balance)))
    .attr("r", String(DOT))
    .attr("fill", "var(--balance-line)");

const pointsOf = (rows: readonly MonthTotalValue[], frame: Frame): string =>
  pipe(
    rows,
    Arr.map((row, index) => `${String(frame.centerOf(index))},${String(frame.y(row.balance))}`),
    Arr.join(" "),
  );

const MonthlySvg = <Msg>({
  html,
  rows,
}: Readonly<{ html: Html.H<Msg>; rows: readonly MonthTotalValue[] }>): Html.SvgElement<
  Msg,
  never,
  SVGSVGElement,
  "svg"
> => {
  const frame = frameOf(rows);
  const bars = pipe(
    rows,
    Arr.map((month, index) =>
      MonthBars({
        html,
        month,
        center: frame.centerOf(index),
        width: BAR_WIDTH,
        y: frame.y,
        label: LABEL,
      }),
    ),
  );
  const dots = pipe(
    rows,
    Arr.map((row, index) => BalanceDot({ html, row, index, frame })),
  );
  const line = html.polyline.attrs({
    points: pointsOf(rows, frame),
    fill: "none",
    stroke: "var(--balance-line)",
    "stroke-width": String(LINE_WIDTH),
  });
  return html.svg
    .class("block h-auto w-full")
    .attrs({ viewBox: `0 0 ${String(WIDTH)} ${String(HEIGHT)}`, "aria-hidden": "true" })
    .children(
      html.g.children(gridOf({ html, frame })),
      html.g.children(bars),
      line,
      html.g.children(dots),
    );
};

/** @hime5 portal.monthly-card.notes-inset */
const NOTES_INSET = "top-[3.75%] end-[1.1111%] bottom-[8.75%] start-[7.7778%]";

const notesOf = (rows: readonly MonthTotalValue[]): readonly ColumnNote[] =>
  pipe(
    rows,
    Arr.map((row) => ({ key: row.month, lines: noteOf(row) })),
  );

const MonthlyChart = <Msg>({
  html,
  rows,
}: Readonly<{ html: Html.H<Msg>; rows: readonly MonthTotalValue[] }>): HtmlElement<Msg, "div"> =>
  html.div
    .class("relative min-w-xl")
    .children(
      MonthlySvg({ html, rows }),
      ColumnNotes({ html, inset: NOTES_INSET, notes: notesOf(rows) }),
    );

/** @stability experimental */
export const MonthlyCard = <Msg>({
  html,
  months,
}: Readonly<{
  html: Html.H<Msg>;
  months: readonly MonthTotalValue[];
}>): HtmlElement<Msg, "section"> => {
  if (!hasMovement(months)) {
    return Section({
      html,
      title: messages.text("monthlyCardTitle"),
      children: [
        html.p.class("text-muted-foreground text-sm").children(messages.text("monthlyCardEmpty")),
      ],
    });
  }
  const chart = MonthlyChart({ html, rows: months });
  return Section({
    html,
    title: messages.text("monthlyCardTitle"),
    children: [
      ChartLegend({ html, items: legend() }),
      html.div.class("-mx-2 overflow-x-auto px-2 pt-1").children(chart),
      MonthlyTable({ html, months }),
    ],
  });
};
