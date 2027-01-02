import { FLOW_NODE_TYPE } from "@masseater.dev/portal-protocol";
import type { PlotNote, Series } from "@r_masseater/plover/ui";
import { Array as Arr, Option, String as Str, pipe } from "effect";

import type { FlowNodeValue, MoneyFlowValue } from "#/money/index.ts";

type Edge = Parameters<typeof PlotNote>[1]["x"];

type RegisteredSeries = Parameters<typeof Series>[1]["series"];

export type Tone = Extract<RegisteredSeries, "income" | "expense" | "total" | "savings">;

/** @hime5 portal.flow.row-height */
const ROW_HEIGHT = 52;

/** @hime5 portal.flow.min-height */
const MIN_HEIGHT = 360;

/** @hime5 portal.flow.savings */
const SAVINGS = ":savings";

const SUBS: readonly FlowNodeValue["nodeType"][] = [
  FLOW_NODE_TYPE.incomeSub,
  FLOW_NODE_TYPE.expenseSub,
];

/** @hime5 portal.flow.tones */
const TONES: Readonly<Record<FlowNodeValue["nodeType"], Tone>> = {
  income: "income",
  "income-sub": "income",
  total: "total",
  expense: "expense",
  "expense-sub": "expense",
};

export const toneOf = (node: FlowNodeValue): Tone => {
  if (Str.endsWith(SAVINGS)(node.id)) {
    return "savings";
  }
  return TONES[node.nodeType];
};

/** @stability experimental */
export const fillOf = (tone: Tone): RegisteredSeries => tone;

/** @hime5 portal.flow.link-fills */
export const LINK_FILLS: Readonly<Record<Tone, RegisteredSeries>> = {
  income: "income-soft",
  expense: "expense-soft",
  total: "total-soft",
  savings: "total-soft",
};

/** @stability experimental */
export const textFillOf = (tone: Tone): Extract<RegisteredSeries, `${Tone}-text`> => `${tone}-text`;

/**
 * @hime5 portal.flow.placements
 * @stability experimental
 */
export const PLACEMENTS: Readonly<Record<FlowNodeValue["nodeType"], Edge>> = {
  income: "start",
  "income-sub": "start",
  total: "start",
  expense: "end",
  "expense-sub": "end",
};

const onRight = (node: FlowNodeValue): boolean => PLACEMENTS[node.nodeType] === "end";

const isSub = (node: FlowNodeValue): boolean => Arr.contains(SUBS, node.nodeType);

export const summarized = (flow: MoneyFlowValue): MoneyFlowValue => {
  const kept = pipe(
    flow.nodes,
    Arr.filter((node) => !isSub(node)),
  );
  const ids = pipe(
    kept,
    Arr.map((node) => node.id),
  );
  return {
    ...flow,
    nodes: kept,
    links: pipe(
      flow.links,
      Arr.filter((link) => Arr.contains(ids, link.source) && Arr.contains(ids, link.target)),
    ),
  };
};

export const hasDetail = (flow: MoneyFlowValue): boolean => pipe(flow.nodes, Arr.some(isSub));

export const linkTone =
  (flow: MoneyFlowValue) =>
  (index: number): Tone =>
    pipe(
      Arr.get(flow.links, index),
      Option.flatMap((link) =>
        pipe(
          flow.nodes,
          Arr.findFirst(
            (node) => node.id !== "total" && (node.id === link.source || node.id === link.target),
          ),
        ),
      ),
      Option.match({ onNone: (): Tone => "total", onSome: toneOf }),
    );

export const flowHeight = (flow: MoneyFlowValue): number => {
  const right = pipe(flow.nodes, Arr.filter(onRight), Arr.length);
  return Math.max(MIN_HEIGHT, Math.max(flow.nodes.length - right, right) * ROW_HEIGHT);
};

/** @hime5 portal.flow.percent */
const PERCENT = 100;

/** @hime5 portal.flow.no-total */
const NO_TOTAL = 0;

/** @hime5 portal.flow.tiny */
const TINY = 1;

export const shareOf = ({ value, whole }: Readonly<{ value: number; whole: number }>): string => {
  if (whole <= NO_TOTAL) {
    return "";
  }
  const share = (value / whole) * PERCENT;
  if (share < TINY) {
    return "<1%";
  }
  return `${String(Math.round(share))}%`;
};
