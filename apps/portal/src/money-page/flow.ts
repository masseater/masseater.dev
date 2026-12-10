import { Array as Arr, Option, String as Str, pipe } from "effect";

import type { FlowNodeValue, MoneyFlowValue } from "#/money/index.ts";

/** @hime5 portal.money-page.flow.placement */
export type Placement = Readonly<{ anchor: "start" | "end"; side: "left" | "right" }>;

/** @hime5 portal.money-page.flow.tone */
export type Tone = "income" | "expense" | "total" | "savings";

/** @hime5 portal.flow.row-height */
const ROW_HEIGHT = 44;

/** @hime5 portal.flow.min-height */
const MIN_HEIGHT = 360;

/** @hime5 portal.flow.savings */
const SAVINGS = ":savings";

/** @hime5 portal.flow.subs */
const SUBS: readonly FlowNodeValue["nodeType"][] = ["income-sub", "expense-sub"];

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

/** @hime5 portal.flow.fills */
export const FILLS: Readonly<Record<Tone, string>> = {
  income: "var(--income)",
  expense: "var(--expense)",
  total: "var(--color-solid-gray-800)",
  savings: "var(--color-solid-gray-536)",
};

/** @hime5 portal.flow.link-fills */
export const LINK_FILLS: Readonly<Record<Tone, string>> = {
  income: "var(--color-green-100)",
  expense: "var(--color-red-100)",
  total: "var(--color-solid-gray-100)",
  savings: "var(--color-solid-gray-100)",
};

/** @hime5 portal.flow.text-fills */
export const TEXT_FILLS: Readonly<Record<Tone, string>> = {
  income: "var(--color-green-800)",
  expense: "var(--color-red-900)",
  total: "var(--color-solid-gray-900)",
  savings: "var(--color-solid-gray-700)",
};

/** @hime5 portal.flow.left */
const LEFT: Placement = { anchor: "start", side: "left" };

/** @hime5 portal.flow.right */
const RIGHT: Placement = { anchor: "end", side: "right" };

/** @hime5 portal.flow.placements */
export const PLACEMENTS: Readonly<Record<FlowNodeValue["nodeType"], Placement>> = {
  income: LEFT,
  "income-sub": LEFT,
  total: LEFT,
  expense: RIGHT,
  "expense-sub": RIGHT,
};

const onRight = (node: FlowNodeValue): boolean => PLACEMENTS[node.nodeType].side === "right";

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

/** @hime5 portal.flow.none */
const NONE = 0;

/** @hime5 portal.flow.tiny */
const TINY = 1;

export const shareOf = ({ value, whole }: Readonly<{ value: number; whole: number }>): string => {
  if (whole <= NONE) {
    return "";
  }
  const share = (value / whole) * PERCENT;
  if (share < TINY) {
    return "<1%";
  }
  return `${String(Math.round(share))}%`;
};
