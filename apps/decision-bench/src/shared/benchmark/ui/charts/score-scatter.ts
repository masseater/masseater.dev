import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array as Arr, Option, pipe } from "effect";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

import type { TaskEntry } from "#/shared/benchmark/model/ranking.ts";
import {
  CARTESIAN_INSET,
  DetailCard,
  PERCENT_SCALE,
  PlotFrame,
  REFERENCE_COLOR,
  across,
  cartesianAxes,
  down,
  percentOf,
  sideAwayFrom,
  ticksAlong,
  ticksOf,
} from "#/shared/benchmark/ui/plot/index.ts";
import type { Hover } from "#/shared/benchmark/ui/plot/index.ts";
import { Figure } from "#/shared/ui/index.ts";

import { scatterPlot } from "./scatter-points.ts";
import type { ScatterPlot } from "./scatter-points.ts";
import { describe } from "./score-scatter-model.ts";
import type { Axis, ScatterPoint } from "./score-scatter-model.ts";

/** @hime5 decision-bench.score-scatter.radius */
const RADIUS = "5";

/** @hime5 decision-bench.score-scatter.hit-radius */
const HIT_RADIUS = "12";

/** @hime5 decision-bench.score-scatter.cap */
const CAP = 3;

/** @hime5 decision-bench.score-scatter.leader-ratio */
const LEADER_RATIO = 0.6;

/** @hime5 decision-bench.score-scatter.mark-font */
const MARK_FONT = "11";

/** @hime5 decision-bench.score-scatter.y-label */
const Y_LABEL = "skill";

/** @hime5 decision-bench.score-scatter.center */
const CENTER = "0";

const skillY = down(PERCENT_SCALE);

const position = ({
  point,
  plot,
}: Readonly<{ point: ScatterPoint; plot: ScatterPlot }>): Readonly<{ x: number; y: number }> => ({
  x: across(plot.domain)(point.measure),
  y: skillY(point.skill),
});

const capAt = <Msg>({
  html,
  x,
  y,
}: Readonly<{ html: Html.H<Msg>; x: string; y: string }>): Html.SvgElement<
  Msg,
  never,
  SVGSVGElement,
  "svg"
> =>
  html.svg.attrs({ x, y, overflow: "visible" }).children(
    html.line.attrs({
      x1: String(-CAP),
      x2: String(CAP),
      y1: CENTER,
      y2: CENTER,
      stroke: REFERENCE_COLOR,
    }),
  );

const leaderOf = <Msg>({
  html,
  point,
}: Readonly<{ html: Html.H<Msg>; point: ScatterPoint }>): View.Children<Msg, never> => {
  if (point.spot.ring === "near") {
    return [];
  }
  return [
    html.line.attrs({
      x1: CENTER,
      y1: CENTER,
      x2: String(point.spot.dx * LEADER_RATIO),
      y2: String(point.spot.dy * LEADER_RATIO),
      stroke: REFERENCE_COLOR,
    }),
  ];
};

const markLabel = <Msg>({
  html,
  point,
}: Readonly<{ html: Html.H<Msg>; point: ScatterPoint }>): Html.SvgElement<
  Msg,
  never,
  SVGTextElement,
  "text"
> => {
  const x = String(point.spot.dx);
  const y = String(point.spot.dy);
  return html.svgText
    .class("fill-muted-foreground")
    .attrs({
      x,
      y,
      "text-anchor": "middle",
      "dominant-baseline": "central",
      "font-size": MARK_FONT,
    })
    .children(point.mark);
};

const markOf = <Msg>({
  html,
  point,
  plot,
  hover,
}: Readonly<{
  html: Html.H<Msg>;
  point: ScatterPoint;
  plot: ScatterPlot;
  hover: Hover<Msg>;
}>): Html.SvgElement<Msg, never, SVGGElement, "g"> => {
  const { x, y } = position({ point, plot });
  const column = percentOf(x);
  const top = percentOf(skillY(point.upper));
  const bottom = percentOf(skillY(point.lower));
  return html.g.key(point.key).children(
    html.line.attrs({ x1: column, x2: column, y1: top, y2: bottom, stroke: REFERENCE_COLOR }),
    capAt({ html, x: column, y: top }),
    capAt({ html, x: column, y: bottom }),
    html.svg
      .attrs({ x: column, y: percentOf(y), overflow: "visible" })
      .on("pointerenter", hover.onEnter(point.key))
      .on("pointerleave", hover.onLeave)
      .children(
        ...leaderOf({ html, point }),
        html.circle.attr("r", HIT_RADIUS).attrs({ cx: CENTER, cy: CENTER, fill: "transparent" }),
        html.circle.attr("r", RADIUS).attrs({ cx: CENTER, cy: CENTER, fill: point.color }),
        markLabel({ html, point }),
      ),
  );
};

const cardOf = <Msg>({
  html,
  plot,
  hover,
}: Readonly<{
  html: Html.H<Msg>;
  plot: ScatterPlot;
  hover: Hover<Msg>;
}>): View.Children<Msg, never> =>
  pipe(
    hover.active,
    Option.flatMap((key) => Arr.findFirst(plot.points, (point) => point.key === key)),
    Option.map((point) =>
      DetailCard({ html, detail: point.detail, side: sideAwayFrom(position({ point, plot })) }),
    ),
    Option.toArray,
  );

/** @stability experimental */
export const ScoreScatter = <Msg>({
  html,
  entries,
  measureOf,
  axis,
  title,
  hover,
}: Readonly<{
  html: Html.H<Msg>;
  entries: readonly TaskEntry[];
  measureOf: (entry: TaskEntry) => number;
  axis: Axis;
  title: string;
  hover: Hover<Msg>;
}>): HtmlElement<Msg, "figure"> => {
  const plot = scatterPlot({ entries, axis, measureOf });
  const xTicks = ticksAlong({
    values: ticksOf(plot.domain),
    place: across(plot.domain),
    format: axis.format,
  });
  const yTicks = ticksAlong({ values: ticksOf(PERCENT_SCALE), place: skillY, format: String });
  const marks = pipe(
    plot.points,
    Arr.map((point) => markOf({ html, point, plot, hover })),
  );
  const frame = PlotFrame({
    html,
    inset: CARTESIAN_INSET,
    size: { kind: "video" },
    label: `${title}: ${describe({ points: plot.points, axis })}`,
    marks: [...cartesianAxes({ html, xTicks, yTicks, bottom: axis.name, left: Y_LABEL }), ...marks],
    overlay: cardOf({ html, plot, hover }),
  });
  return Figure({ html, title, children: [frame] });
};
