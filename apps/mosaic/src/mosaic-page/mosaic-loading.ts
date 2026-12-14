import { Overlay, Pulse, Text, Tone, VisuallyHidden } from "@masseater.dev/plover/ui";
import type { HtmlElement, PulseStep } from "@masseater.dev/plover/ui";
import { Array, Option, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { messages } from "#/messages.ts";

/** @hime5 mosaic.mosaic-loading.side */
const SIDE = 3;

/** @hime5 mosaic.mosaic-loading.gap */
const GAP = 3;

/** @hime5 mosaic.mosaic-loading.width */
const WIDTH = 16;

/** @hime5 mosaic.mosaic-loading.height */
const HEIGHT = 9;

/** @hime5 mosaic.mosaic-loading.radius */
const RADIUS = "1";

/** @hime5 mosaic.mosaic-loading.dim */
const DIM = "0.15";

/** @hime5 mosaic.mosaic-loading.view-box */
const VIEW_BOX = `0 0 ${SIDE * (WIDTH + GAP) - GAP} ${SIDE * (HEIGHT + GAP) - GAP}`;

/** @hime5 mosaic.mosaic-loading.pulses */
const PULSES: readonly PulseStep[] = [0, 1, 2, 3, 4];

/** @hime5 mosaic.mosaic-loading.last */
const LAST: PulseStep = 4;

/** @hime5 mosaic.mosaic-loading.size */
const SIZE = "80";

/** @hime5 mosaic.mosaic-loading.cells */
const cells = Array.makeBy(SIDE * SIDE, (index) => ({
  index,
  left: (index % SIDE) * (WIDTH + GAP),
  top: Math.floor(index / SIDE) * (HEIGHT + GAP),
  step: (index % SIDE) + Math.floor(index / SIDE),
}));

const pulseOf = (step: number): PulseStep =>
  pipe(
    Array.get(PULSES, step),
    Option.getOrElse(() => LAST),
  );

const LoadingCell = <Msg>({
  html,
  cell,
}: Readonly<{ html: Html.H<Msg>; cell: Readonly<(typeof cells)[number]> }>): Html.SvgElement<
  Msg,
  never,
  SVGRectElement,
  "rect"
> =>
  Pulse(html.rect, { step: pulseOf(cell.step) })
    .key(String(cell.index))
    .attrs({
      x: String(cell.left),
      y: String(cell.top),
      width: String(WIDTH),
      height: String(HEIGHT),
      rx: RADIUS,
      fill: "currentColor",
      opacity: DIM,
    });

/** @stability experimental */
export const MosaicLoading = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "div"> => {
  const rects = pipe(
    cells,
    Array.map((cell) => LoadingCell({ html, cell })),
  );
  return Overlay(html.div, { at: "fill" }).children(
    Text(html.div, { tone: Tone.primary }).children(
      VisuallyHidden(html.p).attr("role", "status").children(messages.text("loading")),
      html.svg.attrs({ viewBox: VIEW_BOX, width: SIZE, "aria-hidden": "true" }).children(rects),
    ),
  );
};

/** @stability experimental */
export const MosaicFailed = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "p"> =>
  Pulse(Text(Overlay(html.p, { at: "fill" }), { size: "sm", quiet: true }))
    .attr("role", "alert")
    .children(messages.text("failed"));
