import { sankey } from "d3-sankey";
import type { SankeyLink, SankeyNode } from "d3-sankey";
import { Array as Arr, Option, Predicate, pipe } from "effect";

import type { FlowNodeValue, MoneyFlowValue } from "#/money/index.ts";

import { flowHeight } from "./flow.ts";

/** @hime5 portal.flow-layout.flow-width */
export const FLOW_WIDTH = 960;

/** @hime5 portal.flow-layout.node-width */
const NODE_WIDTH = 16;

/** @hime5 portal.flow-layout.node-padding */
const NODE_PADDING = 36;

/** @hime5 portal.flow-layout.margin */
const MARGIN = { top: 24, right: 8, bottom: 8, left: 8 } as const;

/** @hime5 portal.flow-layout.center-divisor */
const CENTER_DIVISOR = 2;

/** @hime5 portal.flow-layout.no-width */
const NO_WIDTH = 0;

/** @hime5 portal.flow-layout.same */
const SAME = 0;

/** @hime5 portal.money-page.flow-layout.node-extra */
type NodeExtra = Readonly<{ id: string }>;

/** @hime5 portal.money-page.flow-layout.link-extra */
type LinkExtra = Readonly<{ index: number }>;

/** @hime5 portal.money-page.flow-layout.placed-node */
export type PlacedNode = Readonly<{
  node: FlowNodeValue;
  x: number;
  y: number;
  width: number;
  height: number;
  amount: number;
}>;

/** @hime5 portal.money-page.flow-layout.placed-link */
export type PlacedLink = Readonly<{ index: number; path: string }>;

/** @hime5 portal.money-page.flow-layout.flow-layout */
export type FlowLayout = Readonly<{
  width: number;
  height: number;
  nodes: readonly PlacedNode[];
  links: readonly PlacedLink[];
}>;

const numberOr = (value: number | undefined): number => value ?? NO_WIDTH;

const keepOrder = (): number => SAME;

/** @hime5 portal.money-page.flow-layout.placed */
type Placed = SankeyNode<NodeExtra, LinkExtra>;

const isPlaced = (end: Placed | string | number): end is Placed => Predicate.isObject(end);

const endOf = (end: Placed | string | number, pick: (node: Placed) => number | undefined): number =>
  pipe(
    Option.liftPredicate(end, isPlaced),
    Option.flatMap((node) => Option.fromUndefinedOr(pick(node))),
    Option.getOrElse(() => NO_WIDTH),
  );

const bandPath = (link: SankeyLink<NodeExtra, LinkExtra>): string => {
  const half = numberOr(link.width) / CENTER_DIVISOR;
  const sourceX = endOf(link.source, (node) => node.x1);
  const targetX = endOf(link.target, (node) => node.x0);
  const middle = (sourceX + targetX) / CENTER_DIVISOR;
  const sourceY = numberOr(link.y0);
  const targetY = numberOr(link.y1);
  return Arr.join(
    [
      `M${String(sourceX)},${String(sourceY - half)}`,
      `C${String(middle)},${String(sourceY - half)} ${String(middle)},${String(targetY - half)} ${String(targetX)},${String(targetY - half)}`,
      `L${String(targetX)},${String(targetY + half)}`,
      `C${String(middle)},${String(targetY + half)} ${String(middle)},${String(sourceY + half)} ${String(sourceX)},${String(sourceY + half)}`,
      "Z",
    ],
    " ",
  );
};

export const flowLayout = (flow: MoneyFlowValue): FlowLayout => {
  const height = flowHeight(flow);
  const graph = sankey<NodeExtra, LinkExtra>()
    .nodeId((node) => node.id)
    .nodeWidth(NODE_WIDTH)
    .nodePadding(NODE_PADDING)
    .nodeSort(keepOrder)
    .linkSort(keepOrder)
    .extent([
      [MARGIN.left, MARGIN.top],
      [FLOW_WIDTH - MARGIN.right, height - MARGIN.bottom],
    ])({
    nodes: pipe(
      flow.nodes,
      Arr.map((node) => ({ id: node.id })),
    ),
    links: pipe(
      flow.links,
      Arr.map((link, index) => ({
        source: link.source,
        target: link.target,
        value: link.value,
        index,
      })),
    ),
  });
  return {
    width: FLOW_WIDTH,
    height,
    nodes: pipe(
      Arr.zip(flow.nodes, graph.nodes),
      Arr.map(([node, placed]) => ({
        node,
        x: numberOr(placed.x0),
        y: numberOr(placed.y0),
        width: numberOr(placed.x1) - numberOr(placed.x0),
        height: numberOr(placed.y1) - numberOr(placed.y0),
        amount: numberOr(placed.value),
      })),
    ),
    links: pipe(
      graph.links,
      Arr.map((link) => ({ index: link.index, path: bandPath(link) })),
    ),
  };
};
