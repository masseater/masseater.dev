import { verbatim } from "@masseater.dev/plover";
import type { LocalizedText } from "@masseater.dev/plover";
import { Button, List, Series as SeriesMark, Stack, Text } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Array as Arr, Option, pipe } from "effect";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

import type { ModelSeries } from "#/benchmark/model-color.ts";
import { ModelName } from "#/benchmark/model-name.ts";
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
} from "#/benchmark/plot/index.ts";
import type { Domain, Hover } from "#/benchmark/plot/index.ts";
import type { TaskEntry } from "#/benchmark/ranking.ts";
import { messages } from "#/config/index.ts";

import {
  confidenceDomain,
  confidenceTicks,
  describe,
  emphasisOf,
  pointDetail,
  seriesOf,
} from "./reliability-series.ts";
import type { Emphasis, ReliabilityPoint, Series } from "./reliability-series.ts";

export type SeriesControls<Msg> = Readonly<{
  hidden: readonly string[];
  focus: Option.Option<string>;
  hover: Hover<Msg>;
  onToggle: (model: string) => Msg;
  onFocus: (model: string) => Msg;
  onPoint: (point: Readonly<{ model: string; key: string }>) => Msg;
}>;

/** @hime5 decision-bench.reliability-chart.dash */
const DASH = "4 4";

/** @hime5 decision-bench.reliability-chart.next-point */
const NEXT_POINT = 1;

/** @hime5 decision-bench.reliability-chart.radius */
const RADIUS = "4";

/** @hime5 decision-bench.reliability-chart.hit-radius */
const HIT_RADIUS = "10";

/** @hime5 decision-bench.reliability-chart.emphasis */
const EMPHASIS = {
  plain: { width: "2", opacity: "1" },
  focused: { width: "3", opacity: "1" },
  faded: { width: "2", opacity: "0.15" },
} as const satisfies Record<Emphasis, unknown>;

const accuracyY = down(PERCENT_SCALE);

/** @hime5 decision-bench.reliability-chart.place */
type Place = Readonly<{ x: number; y: number }>;

const placeOf =
  (domain: Domain) =>
  (point: ReliabilityPoint): Place => ({
    x: across(domain)(point.confidence),
    y: accuracyY(point.accuracy),
  });

const segmentsOf = <Msg>({
  html,
  places,
  tint,
  emphasis,
}: Readonly<{
  html: Html.H<Msg>;
  places: readonly Place[];
  tint: ModelSeries;
  emphasis: Emphasis;
}>): View.Children<Msg, never> =>
  pipe(
    Arr.zip(places, Arr.drop(places, NEXT_POINT)),
    Arr.map(([from, to], index) =>
      SeriesMark(html.line, { series: tint, shape: "stroke" })
        .key(`segment${index}`)
        .attrs({
          x1: percentOf(from.x),
          y1: percentOf(from.y),
          x2: percentOf(to.x),
          y2: percentOf(to.y),
          "stroke-width": EMPHASIS[emphasis].width,
          "stroke-opacity": EMPHASIS[emphasis].opacity,
        }),
    ),
  );

const seriesMarks = <Msg>({
  html,
  series,
  domain,
  controls,
}: Readonly<{
  html: Html.H<Msg>;
  series: Series;
  domain: Domain;
  controls: SeriesControls<Msg>;
}>): Html.SvgElement<Msg, never, SVGGElement, "g"> => {
  const emphasis = emphasisOf({ focus: controls.focus, model: series.model });
  const place = placeOf(domain);
  const places = pipe(series.points, Arr.map(place));
  return html.g.key(series.model).children(
    ...segmentsOf({ html, places, tint: series.tint, emphasis }),
    ...pipe(
      series.points,
      Arr.map((point) => {
        const { x, y } = place(point);
        return html.svg
          .key(point.key)
          .attrs({ x: percentOf(x), y: percentOf(y), overflow: "visible" })
          .on("pointerenter", controls.onPoint({ model: series.model, key: point.key }))
          .on("pointerleave", controls.hover.onLeave)
          .children(
            html.circle.attr("r", HIT_RADIUS).attrs({ cx: "0", cy: "0", fill: "transparent" }),
            SeriesMark(html.circle, { series: series.tint }).attrs({
              r: RADIUS,
              cx: "0",
              cy: "0",
              "fill-opacity": EMPHASIS[emphasis].opacity,
            }),
          );
      }),
    ),
  );
};

const diagonal = <Msg>({
  html,
  domain,
}: Readonly<{ html: Html.H<Msg>; domain: Domain }>): Html.SvgElement<
  Msg,
  never,
  SVGLineElement,
  "line"
> => {
  const [lowest, highest] = domain;
  return html.line.key("diagonal").attrs({
    x1: percentOf(across(domain)(lowest)),
    y1: percentOf(accuracyY(lowest)),
    x2: percentOf(across(domain)(highest)),
    y2: percentOf(accuracyY(highest)),
    stroke: REFERENCE_COLOR,
    "stroke-dasharray": DASH,
  });
};

const cardOf = <Msg>({
  html,
  visible,
  domain,
  hover,
}: Readonly<{
  html: Html.H<Msg>;
  visible: readonly Series[];
  domain: Domain;
  hover: Hover<Msg>;
}>): View.Children<Msg, never> =>
  pipe(
    hover.active,
    Option.flatMap((key) =>
      Arr.findFirst(visible, (series) =>
        pipe(
          Arr.findFirst(series.points, (point) => point.key === key),
          Option.map((point) => ({ series, point })),
        ),
      ),
    ),
    Option.map(({ series, point }) =>
      DetailCard({
        html,
        detail: pointDetail({ series, point }),
        side: sideAwayFrom(placeOf(domain)(point)),
      }),
    ),
    Option.toArray,
  );

const variantOf = (shown: boolean): "outline" | "ghost" => {
  if (shown) {
    return "outline";
  }
  return "ghost";
};

const legendOf = <Msg>({
  html,
  all,
  controls,
}: Readonly<{
  html: Html.H<Msg>;
  all: readonly Series[];
  controls: SeriesControls<Msg>;
}>): HtmlElement<Msg, "ul"> =>
  Text(List(html.ul, { inline: true, gap: "sm" }), { size: "xs" }).children(
    pipe(
      all,
      Arr.map((series) => {
        const shown = !Arr.contains(controls.hidden, series.model);
        const label = verbatim(series.name);
        return html.li.key(series.model).children(
          Text(
            Button(html, {
              variant: variantOf(shown),
              size: "sm",
              onPress: controls.onToggle(series.model),
            }),
            { quiet: !shown },
          )
            .attr("aria-pressed", `${shown}`)
            .on("pointerenter", controls.onFocus(series.model))
            .on("pointerleave", controls.hover.onLeave)
            .children(ModelName({ html, tint: series.tint, label })),
        );
      }),
    ),
  );

/** @stability experimental */
export const ReliabilityChart = <Msg>({
  html,
  entries,
  title,
  controls,
}: Readonly<{
  html: Html.H<Msg>;
  entries: readonly TaskEntry[];
  title: LocalizedText;
  controls: SeriesControls<Msg>;
}>): HtmlElement<Msg, "div"> => {
  const all = seriesOf(entries);
  const visible = pipe(
    all,
    Arr.filter((series) => !Arr.contains(controls.hidden, series.model)),
  );
  const domain = confidenceDomain(all);
  const xTicks = ticksAlong({
    values: confidenceTicks(domain),
    place: across(domain),
    format: String,
  });
  const yTicks = ticksAlong({ values: ticksOf(PERCENT_SCALE), place: accuracyY, format: String });
  const marks = pipe(
    visible,
    Arr.map((series) => seriesMarks({ html, series, domain, controls })),
  );
  const label = messages.text("chartLabel", { title, body: describe(all) });
  const bottom = messages.text("confidence");
  const left = messages.text("actualAccuracy");
  return Stack(html.div, { gap: "md" }).children(
    PlotFrame({
      html,
      inset: CARTESIAN_INSET,
      size: { kind: "video" },
      label,
      marks: [
        ...cartesianAxes({ html, xTicks, yTicks, bottom, left }),
        diagonal({ html, domain }),
        ...marks,
      ],
      overlay: cardOf({ html, visible, domain, hover: controls.hover }),
    }),
    legendOf({ html, all, controls }),
  );
};
