import { verbatim } from "@r_masseater/plover";
import {
  Badge,
  Cluster,
  PlotCanvas,
  PlotLabel,
  Scroller,
  Series,
  Text,
} from "@r_masseater/plover/ui";
import { Array as Arr, Option, Struct, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { messages, FLOW_VIEW } from "#/config/index.ts";
import { flowLayout } from "#/money-page/flow-layout.ts";
import type { PlacedNode } from "#/money-page/flow-layout.ts";
import {
  fillOf,
  LINK_FILLS,
  PLACEMENTS,
  textFillOf,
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

/** @hime5 portal.flow-card.label-gap */
const LABEL_GAP = 8;

/** @hime5 portal.flow-card.share-gap */
const SHARE_GAP = 6;

/** @hime5 portal.flow-card.amount-line */
const AMOUNT_LINE = 16;

/** @hime5 portal.flow-card.center-divisor */
const CENTER_DIVISOR = 2;

/** @hime5 portal.flow-card.flow */
const FLOW = ["flow"] as const;

const labelX = (placed: PlacedNode): number => {
  if (PLACEMENTS[placed.node.nodeType] === "start") {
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
    PlotLabel(html.tspan, { strong: true })
      .attrs({ x: left, dy: String(-AMOUNT_LINE / CENTER_DIVISOR) })
      .children(verbatim(placed.node.label)),
    PlotLabel(html.tspan)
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
  const share = verbatim(shareOf({ value: placed.amount, whole }));
  const textFill = textFillOf(tone);
  return html.g.key(placed.node.id).children(
    Series(html.rect, { series: fillOf(tone) }).attrs({
      x: String(placed.x),
      y: String(placed.y),
      width: String(placed.width),
      height: String(placed.height),
    }),
    Text(Series(html.svgText, { series: textFill }), {
      bold: true,
      size: "xs",
      numeric: true,
    })
      .attrs({
        x: String(placed.x + placed.width / CENTER_DIVISOR),
        y: String(placed.y - SHARE_GAP),
        "text-anchor": "middle",
      })
      .children(share),
    PlotLabel(html.svgText, { halo: true })
      .attrs({
        x: String(x),
        y: String(placed.y + placed.height / CENTER_DIVISOR),
        "dominant-baseline": "middle",
        "text-anchor": PLACEMENTS[placed.node.nodeType],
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
      Series(html.path.key(String(link.index)), { series: LINK_FILLS[tone(link.index)] }).attr(
        "d",
        link.path,
      ),
    ),
  );
  const marks = pipe(
    layout.nodes,
    Arr.map((placed) => NodeMark({ html, placed, whole })),
  );
  return PlotCanvas(html.svg, { min: "lg" })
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
}>): ReturnType<Html.H<Msg>["nav"]["attr"]> => {
  const detail = MoneyLink({ html, search: Struct.omit(search, FLOW), current: !summary });
  const whole = MoneyLink({
    html,
    search: { ...search, flow: FLOW_VIEW.summary },
    current: summary,
  });
  return Cluster(html.nav, { gap: "xs" })
    .attr("aria-label", messages.text("flowCardTabs"))
    .children(
      Badge(detail, { outline: true }).children(messages.text("flowCardDetail")),
      Badge(whole, { outline: true }).children(messages.text("flowCardSummary")),
    );
};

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
}>): ReturnType<Html.H<Msg>["section"]["attr"]> => {
  const summary = search.flow === FLOW_VIEW.summary;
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
          Text(html.p, { size: "sm", quiet: true }).children(messages.text("flowCardEmpty")),
        onNonEmpty: () =>
          Scroller(html.section, {})
            .attrs({ "aria-label": messages.text("flowCardTitle"), tabindex: "0" })
            .children(FlowChart({ html, flow: shownFlow(flow, summary) })),
      }),
    ],
  });
};
