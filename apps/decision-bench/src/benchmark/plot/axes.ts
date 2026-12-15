import type { LocalizedText } from "@masseater.dev/plover";
import { Text } from "@masseater.dev/plover/ui";
import { Array as Arr, pipe } from "effect";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

import { AXIS_FONT, GRID_COLOR } from "./chart-style.ts";
import { percentOf } from "./scale.ts";

/** @hime5 decision-bench.axes.tick */
export type Tick = Readonly<{ position: number; text: string }>;

/** @hime5 decision-bench.axes.full */
const FULL = "100%";

/** @hime5 decision-bench.axes.start */
const START = "0";

/** @hime5 decision-bench.axes.tick-gap */
const TICK_GAP = "16";

/** @hime5 decision-bench.axes.label-gap */
const LABEL_GAP = "34";

/** @hime5 decision-bench.axes.side-gap */
const SIDE_GAP = "-8";

/** @hime5 decision-bench.axes.side-label-shift */
const SIDE_LABEL_SHIFT = "translate(-40 0) rotate(-90)";

/** @hime5 decision-bench.axes.grid-opacity */
const GRID_OPACITY = "0.2";

const gridLine = <Msg>(html: Html.H<Msg>): Html.SvgElement<Msg, never, SVGLineElement, "line"> =>
  html.line.attrs({ stroke: GRID_COLOR, "stroke-opacity": GRID_OPACITY });

/** @stability experimental */
export const verticalGrid = <Msg>({
  html,
  positions,
}: Readonly<{ html: Html.H<Msg>; positions: readonly number[] }>): View.Children<Msg, never> =>
  pipe(
    positions,
    Arr.map((position) => {
      const x = percentOf(position);
      return gridLine(html).key(`x${position}`).attrs({ x1: x, x2: x, y1: START, y2: FULL });
    }),
  );

/** @stability experimental */
export const horizontalGrid = <Msg>({
  html,
  positions,
}: Readonly<{ html: Html.H<Msg>; positions: readonly number[] }>): View.Children<Msg, never> =>
  pipe(
    positions,
    Arr.map((position) => {
      const y = percentOf(position);
      return gridLine(html).key(`y${position}`).attrs({ x1: START, x2: FULL, y1: y, y2: y });
    }),
  );

const tickText = <Msg>(html: Html.H<Msg>): Html.SvgElement<Msg, never, SVGTextElement, "text"> =>
  Text(html.svgText, { quiet: true }).attrs({ "font-size": AXIS_FONT });

/** @hime5 decision-bench.axes.tick-side */
export type TickSide = "bottom" | "left";

/** @hime5 decision-bench.axes.tick-placement */
const TICK_PLACEMENT: Readonly<
  Record<TickSide, (position: number) => Readonly<Record<string, string>>>
> = {
  bottom: (position) => ({
    x: percentOf(position),
    y: FULL,
    dy: TICK_GAP,
    "text-anchor": "middle",
  }),
  left: (position) => ({
    x: START,
    dx: SIDE_GAP,
    y: percentOf(position),
    "text-anchor": "end",
    "dominant-baseline": "central",
  }),
};

/** @stability experimental */
export const axisTicks = <Msg>({
  html,
  ticks,
  side,
}: Readonly<{ html: Html.H<Msg>; ticks: readonly Tick[]; side: TickSide }>): View.Children<
  Msg,
  never
> =>
  pipe(
    ticks,
    Arr.map(({ position, text }) =>
      tickText(html).key(`${side}${position}`).attrs(TICK_PLACEMENT[side](position)).children(text),
    ),
  );

/** @stability experimental */
export const axisLabels = <Msg>({
  html,
  bottom,
  left,
}: Readonly<{ html: Html.H<Msg>; bottom: LocalizedText; left: LocalizedText }>): View.Children<
  Msg,
  never
> => [
  tickText(html)
    .key("bottom-label")
    .attrs({ x: "50%", y: FULL, dy: LABEL_GAP, "text-anchor": "middle" })
    .children(bottom),
  html.svg
    .key("left-label")
    .attrs({ x: START, y: "50%", overflow: "visible" })
    .children(
      tickText(html).attrs({ transform: SIDE_LABEL_SHIFT, "text-anchor": "middle" }).children(left),
    ),
];

/** @hime5 decision-bench.axes.cartesian-inset */
export const CARTESIAN_INSET = { top: 16, right: 24, bottom: 44, left: 56 } as const;

export const ticksAlong = ({
  values,
  place,
  format,
}: Readonly<{
  values: readonly number[];
  place: (value: number) => number;
  format: (value: number) => string;
}>): readonly Tick[] =>
  pipe(
    values,
    Arr.map((value) => ({ position: place(value), text: format(value) })),
  );

const positionsOf = (ticks: readonly Tick[]): readonly number[] =>
  pipe(
    ticks,
    Arr.map((tick) => tick.position),
  );

/** @stability experimental */
export const cartesianAxes = <Msg>({
  html,
  xTicks,
  yTicks,
  bottom,
  left,
}: Readonly<{
  html: Html.H<Msg>;
  xTicks: readonly Tick[];
  yTicks: readonly Tick[];
  bottom: LocalizedText;
  left: LocalizedText;
}>): View.Children<Msg, never> => [
  ...verticalGrid({ html, positions: positionsOf(xTicks) }),
  ...horizontalGrid({ html, positions: positionsOf(yTicks) }),
  ...axisTicks({ html, ticks: xTicks, side: "bottom" }),
  ...axisTicks({ html, ticks: yTicks, side: "left" }),
  ...axisLabels({ html, bottom, left }),
];
