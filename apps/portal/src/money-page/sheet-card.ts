import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array as Arr, Option, Order, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { messages } from "#/config/index.ts";
import { SHEET_SERIES } from "#/money-page/sheet-chart.ts";
import type { SheetSeries } from "#/money-page/sheet-chart.ts";
import { leftBlocks, rightBlocks, sideTotal } from "#/money-page/sheet.ts";
import type { SheetBlock } from "#/money-page/sheet.ts";
import { yen } from "#/money/index.ts";
import type { BalanceSheetValue } from "#/money/index.ts";
import { Section, asOfNote } from "#/ui/index.ts";

/** @hime5 portal.sheet-card.width */
const WIDTH = 480;

/** @hime5 portal.sheet-card.height */
const HEIGHT = 320;

/** @hime5 portal.sheet-card.header */
const HEADER = 28;

/** @hime5 portal.sheet-card.gap */
const GAP = 16;

/** @hime5 portal.sheet-card.half */
const HALF = 2;

/** @hime5 portal.sheet-card.one-line */
const ONE_LINE = 20;

/** @hime5 portal.sheet-card.two-lines */
const TWO_LINES = 40;

/** @hime5 portal.sheet-card.line */
const LINE = 8;

/** @hime5 portal.sheet-card.dash */
const DASH = "6 4";

/** @hime5 portal.sheet-card.stroke-width */
const STROKE_WIDTH = 2;

/** @hime5 portal.sheet-card.none */
const NONE = 0;

/** @hime5 portal.sheet-card.column */
const COLUMN = (WIDTH - GAP) / HALF;

/** @hime5 portal.money-page.sheet-card.placed-block */
type PlacedBlock = Readonly<{ block: SheetBlock; series: SheetSeries; y: number; height: number }>;

const seriesOf = (block: SheetBlock): SheetSeries =>
  pipe(
    SHEET_SERIES,
    Arr.findFirst((series) => series.tone === block.tone),
    Option.getOrElse(() => ({
      tone: block.tone,
      label: () => block.label,
      fill: "none",
      stroke: "none",
    })),
  );

const rankOf = (block: SheetBlock): number =>
  pipe(
    SHEET_SERIES,
    Arr.findFirstIndex((series) => series.tone === block.tone),
    Option.getOrElse(() => NONE),
  );

const stacked = ({
  blocks,
  whole,
}: Readonly<{ blocks: readonly SheetBlock[]; whole: number }>): readonly PlacedBlock[] => {
  const unit = (HEIGHT - HEADER) / whole;
  return pipe(
    blocks,
    Arr.sortWith(rankOf, Order.Number),
    Arr.mapAccum(HEIGHT, (bottom, block) => {
      const height = block.amount * unit;
      return [bottom - height, { block, series: seriesOf(block), y: bottom - height, height }];
    }),
    ([, placed]) => placed,
  );
};

const BlockLabel = <Msg>({
  html,
  placed,
  x,
}: Readonly<{ html: Html.H<Msg>; placed: PlacedBlock; x: number }>): Html.SvgElement<
  Msg,
  never,
  SVGTextElement,
  "text"
> => {
  const center = { x: x + COLUMN / HALF, y: placed.y + placed.height / HALF };
  const text = html.svgText.attrs({
    x: String(center.x),
    y: String(center.y),
    "dominant-baseline": "middle",
    "text-anchor": "middle",
  });
  if (placed.height < TWO_LINES) {
    return text.class("fill-foreground text-xs font-bold").children(placed.block.label);
  }
  return text.class("fill-foreground text-xs").children(
    html.tspan
      .class("font-bold")
      .attrs({ x: String(center.x), dy: String(-LINE) })
      .children(placed.block.label),
    html.tspan
      .class("tabular-nums")
      .attrs({ x: String(center.x), dy: String(LINE * HALF) })
      .children(yen(placed.block.amount)),
  );
};

const LabelIfRoom = <Msg>({
  html,
  placed,
  x,
}: Readonly<{ html: Html.H<Msg>; placed: PlacedBlock; x: number }>): Html.SvgElement<
  Msg,
  never,
  SVGTextElement,
  "text"
> | null =>
  pipe(
    Option.liftPredicate(placed, (shown) => shown.height >= ONE_LINE),
    Option.map((shown) => BlockLabel({ html, placed: shown, x })),
    Option.getOrNull,
  );

const SideColumn = <Msg>({
  html,
  blocks,
  title,
  whole,
  x,
}: Readonly<{
  html: Html.H<Msg>;
  blocks: readonly SheetBlock[];
  title: string;
  whole: number;
  x: number;
}>): Html.SvgElement<Msg, never, SVGGElement, "g"> =>
  html.g.key(title).children(
    html.svgText
      .class("fill-foreground text-xs font-bold")
      .attrs({ x: String(x + COLUMN / HALF), y: String(HEADER / HALF), "text-anchor": "middle" })
      .children(title),
    ...pipe(
      stacked({ blocks, whole }),
      Arr.map((placed) =>
        html.g.key(placed.block.tone).children(
          html.rect.attrs({
            x: String(x),
            y: String(placed.y),
            width: String(COLUMN),
            height: String(placed.height),
            fill: placed.series.fill,
            stroke: placed.series.stroke,
            "stroke-dasharray": DASH,
            "stroke-width": String(STROKE_WIDTH),
          }),
          LabelIfRoom({ html, placed, x }),
        ),
      ),
    ),
  );

const SheetChart = <Msg>({
  html,
  left,
  right,
  whole,
}: Readonly<{
  html: Html.H<Msg>;
  left: readonly SheetBlock[];
  right: readonly SheetBlock[];
  whole: number;
}>): Html.SvgElement<Msg, never, SVGSVGElement, "svg"> =>
  html.svg
    .class("block h-auto w-full")
    .attrs({
      viewBox: `0 0 ${String(WIDTH)} ${String(HEIGHT)}`,
      role: "img",
      "aria-label": messages.text("sheetCardTitle"),
    })
    .children(
      SideColumn({ html, blocks: left, title: messages.text("sheetCardAssets"), whole, x: NONE }),
      SideColumn({
        html,
        blocks: right,
        title: messages.text("sheetCardLiabilities"),
        whole,
        x: COLUMN + GAP,
      }),
    );

/** @stability experimental */
export const SheetCard = <Msg>({
  html,
  asOf,
  sheet,
}: Readonly<{
  html: Html.H<Msg>;
  asOf: string;
  sheet: BalanceSheetValue;
}>): HtmlElement<Msg, "section"> => {
  const left = leftBlocks(sheet);
  const right = rightBlocks(sheet);
  const whole = Math.max(sideTotal(left), sideTotal(right));
  if (whole <= NONE) {
    return Section({
      html,
      title: messages.text("sheetCardTitle"),
      meta: asOfNote(asOf),
      children: [
        html.p.class("text-muted-foreground text-sm").children(messages.text("sheetCardEmpty")),
      ],
    });
  }
  return Section({
    html,
    title: messages.text("sheetCardTitle"),
    meta: asOfNote(asOf),
    children: [SheetChart({ html, left, right, whole })],
  });
};
