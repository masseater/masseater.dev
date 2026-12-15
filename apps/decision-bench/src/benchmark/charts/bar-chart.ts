import type { LocalizedText } from "@masseater.dev/plover";
import { formatList, verbatim } from "@masseater.dev/plover";
import { Mark, Series, Text, Tone } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Array as Arr, Option, pipe } from "effect";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

import { pointsOf, toPercentPoints } from "#/benchmark/format.ts";
import type { ModelSeries } from "#/benchmark/model-color.ts";
import {
  AXIS_FONT,
  DetailCard,
  FULL_PERCENT,
  HALF_CAP,
  MARK_RADIUS,
  ORIGIN,
  PERCENT_SCALE,
  PlotFrame,
  REFERENCE_COLOR,
  across,
  axisTicks,
  percentOf,
  sideAwayFrom,
  ticksOf,
  verticalGrid,
} from "#/benchmark/plot/index.ts";
import type { Detail, Hover } from "#/benchmark/plot/index.ts";
import { messages } from "#/config/index.ts";

import type { ChartRow } from "./chart-row.ts";

/** @hime5 decision-bench.bar-chart.label-width */
const LABEL_WIDTH = 104;

/** @hime5 decision-bench.bar-chart.value-width */
const VALUE_WIDTH = 48;

/** @hime5 decision-bench.bar-chart.row-height */
const ROW_HEIGHT = 36;

/** @hime5 decision-bench.bar-chart.axis-height */
const AXIS_HEIGHT = 32;

/** @hime5 decision-bench.bar-chart.bar-size */
const BAR_SIZE = 14;

/** @hime5 decision-bench.bar-chart.half */
const HALF = 2;

/** @hime5 decision-bench.bar-chart.label-gap */
const LABEL_GAP = "-8";

/** @hime5 decision-bench.bar-chart.value-gap */
const VALUE_GAP = "8";

/** @hime5 decision-bench.bar-chart.hover-opacity */
const HOVER_OPACITY = "0.5";

/** @hime5 decision-bench.bar-chart.hidden-opacity */
const HIDDEN_OPACITY = "0";

/** @hime5 decision-bench.bar-chart.next-row */
const NEXT_ROW = 1;

/** @hime5 decision-bench.bar-chart.inset */
const INSET = { top: ORIGIN, right: VALUE_WIDTH, bottom: AXIS_HEIGHT, left: LABEL_WIDTH } as const;

/** @hime5 decision-bench.bar-chart.interval */
type Interval = Readonly<{ lower: number; upper: number }>;

/** @hime5 decision-bench.bar-chart.bar-point */
type BarPoint = Readonly<{
  key: string;
  label: string;
  tint: ModelSeries;
  value: number;
  detail: Detail;
  interval: Option.Option<Interval>;
}>;

const toPoint = (row: ChartRow): readonly BarPoint[] => {
  if (row.status === "unsupported") {
    return [];
  }
  const base = {
    key: row.key,
    label: row.label,
    tint: row.tint,
    value: toPercentPoints(row.ratio),
    detail: row.detail,
  };
  if (row.status === "point") {
    return [{ ...base, interval: Option.none() }];
  }
  return [
    {
      ...base,
      interval: Option.some({
        lower: toPercentPoints(row.interval.lower),
        upper: toPercentPoints(row.interval.upper),
      }),
    },
  ];
};

const toPoints = (rows: readonly ChartRow[]): readonly BarPoint[] =>
  pipe(
    rows,
    Arr.flatMap((row) => toPoint(row)),
  );

const describe = ({
  points,
  title,
}: Readonly<{ points: readonly BarPoint[]; title: LocalizedText }>): LocalizedText =>
  messages.text("chartPoints", {
    title,
    points: pipe(
      points,
      Arr.map(({ label, value }) => messages.text("barPoint", { label, value: pointsOf(value) })),
      (shown) => formatList(shown, { type: "unit", style: "narrow" }),
    ),
  });

const position = across(PERCENT_SCALE);

const centerOf = (index: number): number => index * ROW_HEIGHT + ROW_HEIGHT / HALF;

const whisker = <Msg>({
  html,
  center,
  interval,
}: Readonly<{ html: Html.H<Msg>; center: number; interval: Interval }>): View.Children<
  Msg,
  never
> => {
  const lower = percentOf(position(interval.lower));
  const upper = percentOf(position(interval.upper));
  const line = html.line.attrs({ stroke: REFERENCE_COLOR });
  const top = String(center - HALF_CAP);
  const bottom = String(center + HALF_CAP);
  return [
    line.key("span").attrs({ x1: lower, x2: upper, y1: String(center), y2: String(center) }),
    html.line
      .key("lower")
      .attrs({ stroke: REFERENCE_COLOR, x1: lower, x2: lower, y1: top, y2: bottom }),
    html.line
      .key("upper")
      .attrs({ stroke: REFERENCE_COLOR, x1: upper, x2: upper, y1: top, y2: bottom }),
  ];
};

const highlightOf = <Msg>({ hover, key }: Readonly<{ hover: Hover<Msg>; key: string }>): string => {
  if (Option.contains(hover.active, key)) {
    return HOVER_OPACITY;
  }
  return HIDDEN_OPACITY;
};

const row = <Msg>({
  html,
  point,
  index,
  hover,
}: Readonly<{
  html: Html.H<Msg>;
  point: BarPoint;
  index: number;
  hover: Hover<Msg>;
}>): Html.SvgElement<Msg, never, SVGGElement, "g"> => {
  const center = centerOf(index);
  const width = percentOf(position(Math.max(ORIGIN, point.value)));
  const text = Text(html.svgText, { quiet: true }).attrs({
    "font-size": AXIS_FONT,
    y: String(center),
    "dominant-baseline": "central",
  });
  return html.g
    .key(point.key)
    .on("pointerenter", hover.onEnter(point.key))
    .on("pointerleave", hover.onLeave)
    .children(
      Mark(html.rect, { tone: Tone.muted }).attrs({
        x: String(ORIGIN),
        y: String(index * ROW_HEIGHT),
        width: "100%",
        height: String(ROW_HEIGHT),
        "fill-opacity": highlightOf({ hover, key: point.key }),
      }),
      Series(html.rect, { series: point.tint }).attrs({
        x: String(ORIGIN),
        y: String(center - BAR_SIZE / HALF),
        width,
        height: String(BAR_SIZE),
        rx: MARK_RADIUS,
      }),
      ...Option.match(point.interval, {
        onNone: () => [],
        onSome: (interval) => whisker({ html, center, interval }),
      }),
      text
        .attrs({ x: String(ORIGIN), dx: LABEL_GAP, "text-anchor": "end" })
        .children(verbatim(point.label)),
      text.attrs({ x: "100%", dx: VALUE_GAP }).children(pointsOf(point.value)),
    );
};

const cardOf = <Msg>({
  html,
  points,
  hover,
}: Readonly<{
  html: Html.H<Msg>;
  points: readonly BarPoint[];
  hover: Hover<Msg>;
}>): View.Children<Msg, never> =>
  pipe(
    hover.active,
    Option.flatMap((key) => Arr.findFirstIndex(points, (point) => point.key === key)),
    Option.flatMap((index) =>
      Option.map(Arr.get(points, index), (point) => ({
        detail: point.detail,
        y: ((index + NEXT_ROW) / points.length) * FULL_PERCENT,
      })),
    ),
    Option.map(({ detail, y }) =>
      DetailCard({ html, detail, side: sideAwayFrom({ x: ORIGIN, y }) }),
    ),
    Option.toArray,
  );

/** @stability experimental */
export const BarChart = <Msg>({
  html,
  rows,
  title,
  hover,
}: Readonly<{
  html: Html.H<Msg>;
  rows: readonly ChartRow[];
  title: LocalizedText;
  hover: Hover<Msg>;
}>): HtmlElement<Msg, "div"> => {
  const points = toPoints(rows);
  const ticks = pipe(
    ticksOf(PERCENT_SCALE),
    Arr.map((tick) => ({ position: position(tick), text: String(tick) })),
  );
  const positions = pipe(
    ticks,
    Arr.map((tick) => tick.position),
  );
  const rowMarks = pipe(
    points,
    Arr.map((point, index) => row({ html, point, index, hover })),
  );
  return PlotFrame({
    html,
    inset: INSET,
    size: { kind: "rows", height: points.length * ROW_HEIGHT + AXIS_HEIGHT },
    label: describe({ points, title }),
    marks: [
      ...verticalGrid({ html, positions }),
      ...rowMarks,
      ...axisTicks({ html, ticks, side: "bottom" }),
    ],
    overlay: cardOf({ html, points, hover }),
  });
};
