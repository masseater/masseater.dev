import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array, Option, pipe } from "effect";
import type { Html } from "effect/ui/html";

/** @hime5 mosaic.mosaic-loading.label */
const LABEL = "読み込み中";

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

/** @hime5 mosaic.mosaic-loading.still */
const STILL = "";

/** @hime5 mosaic.mosaic-loading.pulses */
const PULSES = [
  "animate-cell-pulse-0 motion-reduce:animate-cell-pulse-slow-0",
  "animate-cell-pulse-1 motion-reduce:animate-cell-pulse-slow-1",
  "animate-cell-pulse-2 motion-reduce:animate-cell-pulse-slow-2",
  "animate-cell-pulse-3 motion-reduce:animate-cell-pulse-slow-3",
  "animate-cell-pulse-4 motion-reduce:animate-cell-pulse-slow-4",
] as const;

/** @hime5 mosaic.mosaic-loading.cells */
const cells = Array.makeBy(SIDE * SIDE, (index) => ({
  index,
  left: (index % SIDE) * (WIDTH + GAP),
  top: Math.floor(index / SIDE) * (HEIGHT + GAP),
  step: (index % SIDE) + Math.floor(index / SIDE),
}));

const pulseOf = (step: number): string =>
  pipe(
    Array.get(PULSES, step),
    Option.getOrElse(() => STILL),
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
  html.rect
    .key(String(cell.index))
    .class(pulseOf(cell.step))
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
  return html.div
    .class("absolute inset-0 grid place-items-center")
    .children(
      html.progress.class("sr-only").attr("aria-label", LABEL),
      html.svg
        .class("text-primary w-20")
        .attrs({ viewBox: VIEW_BOX, "aria-hidden": "true" })
        .children(rects),
    );
};

/** @stability experimental */
export const MosaicStatus = <Msg>({
  html,
  message,
}: Readonly<{ html: Html.H<Msg>; message: string }>): HtmlElement<Msg, "p"> =>
  html.p
    .attr("role", "alert")
    .class(
      "text-muted-foreground absolute inset-0 grid place-items-center text-sm motion-safe:animate-pulse",
    )
    .children(message);
