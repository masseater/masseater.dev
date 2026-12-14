import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { LocalizedText } from "@masseater.dev/plover";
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

/** @hime5 decision-bench.detail-card.card-side */
export type CardSide = Readonly<{ horizontal: "left" | "right"; vertical: "top" | "bottom" }>;

/** @hime5 decision-bench.detail-card.half */
const HALF = 50;

/** @hime5 decision-bench.detail-card.side-class */
const SIDE_CLASS = { left: "start-0", right: "end-0", top: "top-0", bottom: "bottom-0" } as const;

const horizontalAway = (across: number): CardSide["horizontal"] => {
  if (across > HALF) {
    return "left";
  }
  return "right";
};

const verticalAway = (down: number): CardSide["vertical"] => {
  if (down > HALF) {
    return "top";
  }
  return "bottom";
};

export const sideAwayFrom = ({ x, y }: Readonly<{ x: number; y: number }>): CardSide => ({
  horizontal: horizontalAway(x),
  vertical: verticalAway(y),
});

/** @stability experimental */
export const DetailCard = <Msg>({
  html,
  detail,
  side,
}: Readonly<{ html: Html.H<Msg>; detail: Detail; side: CardSide }>): HtmlElement<Msg, "div"> =>
  html.div
    .class(
      "bg-popover text-popover-foreground absolute flex min-w-56 flex-col gap-0.5 rounded-md border px-3 py-2 text-xs shadow-md",
      SIDE_CLASS[side.horizontal],
      SIDE_CLASS[side.vertical],
    )
    .children(
      html.p.class("mb-1 text-sm font-medium").children(detail.title),
      ...pipe(
        detail.rows,
        Arr.map(({ name, value }) =>
          html.p
            .key(name)
            .class("flex justify-between gap-4")
            .children(
              html.span.class("text-muted-foreground").children(name),
              html.span.class("tabular-nums").children(value),
            ),
        ),
      ),
    );
