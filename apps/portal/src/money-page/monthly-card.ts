import { formatNumber } from "@r_masseater/plover";
import type { verbatim } from "@r_masseater/plover";
import {
  PlotCanvas,
  PlotFrame,
  PlotLabel,
  PlotRule,
  Scroller,
  Series,
  Text,
} from "@r_masseater/plover/ui";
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
  spansOf,
} from "#/money/index.ts";
import type { MonthTotalValue } from "#/money/index.ts";
import { ChartLegend, ColumnNotes, Section } from "#/ui/index.ts";
import type { ColumnNote, LegendItem } from "#/ui/index.ts";

import { MonthlyTable } from "./monthly-table.ts";

type LocalizedText = ReturnType<typeof verbatim>;

const legend = (): readonly LegendItem[] => [
  { key: "income", label: MONEY_LABELS.income(), series: "income", shape: "swatch" },
  { key: "expense", label: MONEY_LABELS.expense(), series: "expense", shape: "swatch" },
  { key: "balance", label: MONEY_LABELS.balance(), series: "balance", shape: "bar" },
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
const LABEL = { y: HEIGHT - LABEL_GAP } as const;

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
    Arr.flatMap((row) => [row.income, spansOf(row).expense.low, row.balance]),
  );
  const [low, high] = nice(Math.min(ZERO, ...values), Math.max(ZERO, ...values), TICK_COUNT);
  return [low, high];
};

const noteOf = (row: MonthTotalValue): readonly LocalizedText[] => [
  ...monthLines(row),
  moneyLine(MONEY_LABELS.balance(), signedYen(row.balance)),
];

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
    PlotRule(html.line, { faint: tick !== ZERO }).attrs({
      x1: String(PLOT.left),
      x2: String(WIDTH - PLOT.right),
      y1: level,
      y2: level,
    }),
    PlotLabel(html.svgText)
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
  Series(html.circle.key(row.month), { series: "balance" })
    .attrs({
      cx: String(frame.centerOf(index)),
      cy: String(frame.y(row.balance)),
    })
    .attr("r", String(DOT));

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
  const line = Series(html.polyline, { series: "balance", shape: "stroke" }).attrs({
    points: pointsOf(rows, frame),
    "stroke-width": String(LINE_WIDTH),
  });
  return PlotCanvas(html.svg, { min: "md" })
    .attrs({ viewBox: `0 0 ${String(WIDTH)} ${String(HEIGHT)}`, "aria-hidden": "true" })
    .children(
      html.g.children(gridOf({ html, frame })),
      html.g.children(bars),
      line,
      html.g.children(dots),
    );
};

const notesOf = (rows: readonly MonthTotalValue[]): readonly ColumnNote[] =>
  pipe(
    rows,
    Arr.map((row) => ({ key: row.month, lines: noteOf(row) })),
  );

const MonthlyChart = <Msg>({
  html,
  rows,
}: Readonly<{ html: Html.H<Msg>; rows: readonly MonthTotalValue[] }>): ReturnType<
  Html.H<Msg>["div"]["attr"]
> =>
  PlotFrame(html.div).children(
    MonthlySvg({ html, rows }),
    ColumnNotes({ html, notes: notesOf(rows), box: { width: WIDTH, height: HEIGHT, inset: PLOT } }),
  );

/** @stability experimental */
export const MonthlyCard = <Msg>({
  html,
  months,
}: Readonly<{
  html: Html.H<Msg>;
  months: readonly MonthTotalValue[];
}>): ReturnType<Html.H<Msg>["section"]["attr"]> => {
  if (!hasMovement(months)) {
    return Section({
      html,
      title: messages.text("monthlyCardTitle"),
      children: [
        Text(html.p, { size: "sm", quiet: true }).children(messages.text("monthlyCardEmpty")),
      ],
    });
  }
  const chart = MonthlyChart({ html, rows: months });
  return Section({
    html,
    title: messages.text("monthlyCardTitle"),
    children: [
      ChartLegend({ html, items: legend() }),
      Scroller(html.div, {}).children(chart),
      MonthlyTable({ html, months }),
    ],
  });
};
