import type { HtmlElement } from "@masseater.dev/effect-ui";
import { verbatim } from "@masseater.dev/plover";
import { Array as Arr, Option, Struct, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { messages } from "#/config/index.ts";
import { flowLayout } from "#/money-page/flow-layout.ts";
import type { PlacedNode } from "#/money-page/flow-layout.ts";
import {
  FILLS,
  LINK_FILLS,
  PLACEMENTS,
  TEXT_FILLS,
  hasDetail,
  linkTone,
  shareOf,
  summarized,
  toneOf,
} from "#/money-page/flow.ts";
import { MoneyLink, yen } from "#/money/index.ts";
import type { MoneyFlowValue } from "#/money/index.ts";
import type { MoneySearchValue } from "#/routes/index.ts";
import { Section, asOfNote } from "#/ui/index.ts";

/** @hime5 portal.flow-card.tab */
const TAB =
  "text-muted-foreground hover:text-foreground aria-[current=page]:border-foreground aria-[current=page]:text-foreground -mb-px border-b-4 border-transparent pb-2 text-sm font-bold";

/** @hime5 portal.flow-card.label-gap */
const LABEL_GAP = 8;

/** @hime5 portal.flow-card.share-gap */
const SHARE_GAP = 6;

/** @hime5 portal.flow-card.amount-line */
const AMOUNT_LINE = 16;

/** @hime5 portal.flow-card.halo */
const HALO = 4;

/** @hime5 portal.flow-card.half */
const HALF = 2;

/** @hime5 portal.flow-card.focusable */
const FOCUSABLE = "0";

/** @hime5 portal.flow-card.flow */
const FLOW = ["flow"] as const;

const labelX = (placed: PlacedNode): number => {
  if (PLACEMENTS[placed.node.nodeType].side === "left") {
    return placed.x + placed.width + LABEL_GAP;
  }
  return placed.x - LABEL_GAP;
};

const nameLines = <Msg>({
  html,
  placed,
  x,
}: Readonly<{ html: Html.H<Msg>; placed: PlacedNode; x: number }>): readonly Html.SvgElement<
  Msg,
  never,
  SVGTSpanElement,
  "tspan"
>[] => {
  const left = String(x);
  return [
    html.tspan
      .class("fill-foreground text-xs font-bold")
      .attrs({ x: left, dy: String(-AMOUNT_LINE / HALF) })
      .children(verbatim(placed.node.label)),
    html.tspan
      .class("fill-muted-foreground text-xs tabular-nums")
      .attrs({ x: left, dy: String(AMOUNT_LINE) })
      .children(yen(placed.amount)),
  ];
};

const NodeMark = <Msg>({
  html,
  placed,
  whole,
}: Readonly<{ html: Html.H<Msg>; placed: PlacedNode; whole: number }>): Html.SvgElement<
  Msg,
  never,
  SVGGElement,
  "g"
> => {
  const tone = toneOf(placed.node);
  const x = labelX(placed);
  return html.g.key(placed.node.id).children(
    html.rect.attrs({
      x: String(placed.x),
      y: String(placed.y),
      width: String(placed.width),
      height: String(placed.height),
      fill: FILLS[tone],
    }),
    html.svgText
      .class("text-xs font-bold tabular-nums")
      .attrs({
        x: String(placed.x + placed.width / HALF),
        y: String(placed.y - SHARE_GAP),
        fill: TEXT_FILLS[tone],
        "text-anchor": "middle",
      })
      .children(shareOf({ value: placed.amount, whole })),
    html.svgText
      .attrs({
        x: String(x),
        y: String(placed.y + placed.height / HALF),
        "dominant-baseline": "middle",
        "paint-order": "stroke",
        stroke: "var(--card)",
        "stroke-linejoin": "round",
        "stroke-width": String(HALO),
        "text-anchor": PLACEMENTS[placed.node.nodeType].anchor,
      })
      .children(...nameLines({ html, placed, x })),
  );
};

const FlowChart = <Msg>({
  html,
  flow,
}: Readonly<{ html: Html.H<Msg>; flow: MoneyFlowValue }>): Html.SvgElement<
  Msg,
  never,
  SVGSVGElement,
  "svg"
> => {
  const layout = flowLayout(flow);
  const tone = linkTone(flow);
  const whole = Math.max(flow.income, flow.expense);
  const bands = pipe(
    layout.links,
    Arr.map((link) =>
      html.path
        .key(String(link.index))
        .attr("d", link.path)
        .attr("fill", LINK_FILLS[tone(link.index)]),
    ),
  );
  const marks = pipe(
    layout.nodes,
    Arr.map((placed) => NodeMark({ html, placed, whole })),
  );
  return html.svg
    .class("block h-auto w-full min-w-180")
    .attrs({
      viewBox: `0 0 ${String(layout.width)} ${String(layout.height)}`,
      role: "img",
      "aria-label": messages.text("flowCardTitle"),
    })
    .children(html.g.children(bands), html.g.children(marks));
};

const FlowTabs = <Msg>({
  html,
  search,
  summary,
}: Readonly<{
  html: Html.H<Msg>;
  search: MoneySearchValue;
  summary: boolean;
}>): HtmlElement<Msg, "nav"> =>
  html.nav
    .class("flex gap-6 border-b")
    .attr("aria-label", messages.text("flowCardTabs"))
    .children(
      MoneyLink({ html, search: Struct.omit(search, FLOW), current: !summary })
        .class(TAB)
        .children(messages.text("flowCardDetail")),
      MoneyLink({ html, search: { ...search, flow: "summary" }, current: summary })
        .class(TAB)
        .children(messages.text("flowCardSummary")),
    );

const shownFlow = (flow: MoneyFlowValue, summary: boolean): MoneyFlowValue => {
  if (summary) {
    return summarized(flow);
  }
  return flow;
};

/** @stability experimental */
export const FlowCard = <Msg>({
  html,
  asOf,
  flow,
  search,
}: Readonly<{
  html: Html.H<Msg>;
  asOf: string;
  flow: MoneyFlowValue;
  search: MoneySearchValue;
}>): HtmlElement<Msg, "section"> => {
  const summary = search.flow === "summary";
  return Section({
    html,
    title: messages.text("flowCardTitle"),
    meta: asOfNote(asOf),
    children: [
      pipe(
        Option.liftPredicate(flow, hasDetail),
        Option.map(() => FlowTabs({ html, search, summary })),
        Option.getOrNull,
      ),
      Arr.match(flow.links, {
        onEmpty: () =>
          html.p.class("text-muted-foreground text-sm").children(messages.text("flowCardEmpty")),
        onNonEmpty: () =>
          html.section
            .class("-mx-2 overflow-x-auto px-2")
            .attrs({ "aria-label": messages.text("flowCardTitle"), tabindex: FOCUSABLE })
            .children(FlowChart({ html, flow: shownFlow(flow, summary) })),
      }),
    ],
  });
};
