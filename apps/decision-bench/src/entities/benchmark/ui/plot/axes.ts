import type { View } from "@effect/ui";
import type { Html } from "@effect/ui/html";
import { Array as Arr, pipe } from "effect";

import { AXIS_FONT, GRID_COLOR } from "./chart-style.ts";
import { percentOf } from "./scale.ts";

export type Tick = Readonly<{ position: number; text: string }>;

const FULL = "100%";
const START = "0";
const TICK_GAP = "16";
const LABEL_GAP = "34";
const SIDE_GAP = "-8";
const SIDE_LABEL_SHIFT = "translate(-40 0) rotate(-90)";
const GRID_OPACITY = "0.5";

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
  html.svgText.class("fill-muted-foreground").attrs({ "font-size": AXIS_FONT });

/** @stability experimental */
export const bottomTicks = <Msg>({
  html,
  ticks,
}: Readonly<{ html: Html.H<Msg>; ticks: readonly Tick[] }>): View.Children<Msg, never> =>
  pipe(
    ticks,
    Arr.map(({ position, text }) =>
      tickText(html)
        .key(`bottom${position}`)
        .attrs({ x: percentOf(position), y: FULL, dy: TICK_GAP, "text-anchor": "middle" })
        .children(text),
    ),
  );

/** @stability experimental */
export const leftTicks = <Msg>({
  html,
  ticks,
}: Readonly<{ html: Html.H<Msg>; ticks: readonly Tick[] }>): View.Children<Msg, never> =>
  pipe(
    ticks,
    Arr.map(({ position, text }) =>
      tickText(html)
        .key(`left${position}`)
        .attrs({
          x: START,
          dx: SIDE_GAP,
          y: percentOf(position),
          "text-anchor": "end",
          "dominant-baseline": "central",
        })
        .children(text),
    ),
  );

/** @stability experimental */
export const axisLabels = <Msg>({
  html,
  bottom,
  left,
}: Readonly<{ html: Html.H<Msg>; bottom: string; left: string }>): View.Children<Msg, never> => [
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
  bottom: string;
  left: string;
}>): View.Children<Msg, never> => [
  ...verticalGrid({ html, positions: positionsOf(xTicks) }),
  ...horizontalGrid({ html, positions: positionsOf(yTicks) }),
  ...bottomTicks({ html, ticks: xTicks }),
  ...leftTicks({ html, ticks: yTicks }),
  ...axisLabels({ html, bottom, left }),
];
