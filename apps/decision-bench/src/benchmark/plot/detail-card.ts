import type { LocalizedText } from "@masseater.dev/plover";
import { Cluster, PlotNote, Text } from "@masseater.dev/plover/ui";
import type { HtmlElement, PlotCorner } from "@masseater.dev/plover/ui";
import { Array as Arr, pipe } from "effect";
import type { Html } from "effect/ui/html";

/**
 * @hime5 decision-bench.detail-card.detail-row
 * @stability experimental
 */
export type DetailRow = Readonly<{ name: LocalizedText; value: LocalizedText }>;

/**
 * @hime5 decision-bench.detail-card.detail
 * @stability experimental
 */
export type Detail = Readonly<{ title: LocalizedText; rows: readonly DetailRow[] }>;

/**
 * @hime5 decision-bench.detail-card.card-side
 * @stability experimental
 */
export type CardSide = PlotCorner;

/** @hime5 decision-bench.detail-card.half */
const HALF = 50;

const horizontalAway = (across: number): CardSide["x"] => {
  if (across > HALF) {
    return "start";
  }
  return "end";
};

const verticalAway = (down: number): CardSide["y"] => {
  if (down > HALF) {
    return "top";
  }
  return "bottom";
};

/** @stability experimental */
export const sideAwayFrom = ({ x, y }: Readonly<{ x: number; y: number }>): CardSide => ({
  x: horizontalAway(x),
  y: verticalAway(y),
});

/** @stability experimental */
export const DetailCard = <Msg>({
  html,
  detail,
  side,
}: Readonly<{ html: Html.H<Msg>; detail: Detail; side: CardSide }>): HtmlElement<Msg, "div"> =>
  PlotNote(html.div, side).children(
    Text(html.p, { size: "sm", bold: true }).children(detail.title),
    ...pipe(
      detail.rows,
      Arr.map(({ name, value }) =>
        Cluster(html.p, { justify: "between", gap: "md", nowrap: true })
          .key(name)
          .children(
            Text(html.span, { quiet: true }).children(name),
            Text(html.span, { numeric: true }).children(value),
          ),
      ),
    ),
  );
