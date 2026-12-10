import { Array as Arr, Option, Record as Rec, Schema, pipe } from "effect";

/** @hime5 portfolio.entry.cascade.column */
export type Column = "left" | "right";

/** @hime5 portfolio.entry.cascade.stage */
export type Stage = Readonly<{ id: string; label: string; rows: number }>;

/** @hime5 portfolio.entry.cascade.cascade-node */
export type CascadeNode = Readonly<{
  id: string;
  label: string;
  detail: string;
  stage: string;
  column: Column;
  row: number;
}>;

/** @hime5 portfolio.entry.cascade.cascade-link */
export type CascadeLink = Readonly<{ source: string; target: string; label: string }>;

/** @hime5 portfolio.entry.cascade.link-direction */
export type LinkDirection = "down" | "across" | "down-across";

/** @hime5 portfolio.entry.cascade.stop-delays */
export type StopDelays = Readonly<Record<string, number>>;

/**
 * @hime5 portfolio.entry.cascade.cascade-state-schema
 * @stability experimental
 */
export const CascadeStateSchema = Schema.Union([
  Schema.Struct({ status: Schema.Literal("running") }),
  Schema.Struct({ status: Schema.Literal("playing"), round: Schema.Int }),
  Schema.Struct({ status: Schema.Literal("stopped"), origin: Schema.String, round: Schema.Int }),
]);

export type CascadeState = typeof CascadeStateSchema.Type;

/** @hime5 portfolio.cascade.running */
export const RUNNING: CascadeState = { status: "running" };

/** @hime5 portfolio.cascade.first-round */
const FIRST_ROUND = 1;

/** @hime5 portfolio.cascade.next */
const NEXT = 1;

/** @hime5 portfolio.cascade.origin-depth */
const ORIGIN_DEPTH = 0;

/** @hime5 portfolio.cascade.first-stage */
const FIRST_STAGE = 0;

/** @hime5 portfolio.cascade.stage-gap */
const STAGE_GAP = 1400;

/** @hime5 portfolio.cascade.hop-gap */
const HOP_GAP = 600;

/** @hime5 portfolio.cascade.stages */
export const stages: readonly Stage[] = [
  { id: "own", label: "当事者の店", rows: 2 },
  { id: "partner", label: "取引先", rows: 2 },
  { id: "competitor", label: "取引のない競合", rows: 1 },
  { id: "world", label: "世界中", rows: 3 },
];

/** @hime5 portfolio.cascade.cascade-nodes */
export const cascadeNodes: readonly CascadeNode[] = [
  { id: "allnet", label: "ALL.Net", detail: "2026年11月", stage: "own", column: "left", row: 0 },
  {
    id: "arcade",
    label: "ゲームセンター",
    detail: "全国、太鼓の達人も",
    stage: "own",
    column: "right",
    row: 0,
  },
  { id: "nichirei", label: "ニチレイ", detail: "2026年7月", stage: "own", column: "left", row: 1 },
  {
    id: "kfc",
    label: "KFC の全店舗",
    detail: "",
    stage: "own",
    column: "right",
    row: 1,
  },
  {
    id: "askul",
    label: "アスクル",
    detail: "2025年10月",
    stage: "partner",
    column: "left",
    row: 0,
  },
  {
    id: "muji",
    label: "無印良品とロフト",
    detail: "ネットストア",
    stage: "partner",
    column: "right",
    row: 0,
  },
  { id: "asahi", label: "アサヒ", detail: "2025年9月", stage: "partner", column: "left", row: 1 },
  {
    id: "pb",
    label: "コンビニの PB",
    detail: "クリアクーラーなど",
    stage: "partner",
    column: "right",
    row: 1,
  },
  {
    id: "kirin",
    label: "キリン",
    detail: "業務用ビールと歳暮",
    stage: "competitor",
    column: "right",
    row: 0,
  },
  {
    id: "crowdstrike",
    label: "CrowdStrike",
    detail: "2024年7月",
    stage: "world",
    column: "left",
    row: 0,
  },
  { id: "windows", label: "Windows", detail: "約850万台", stage: "world", column: "right", row: 0 },
  {
    id: "hospital",
    label: "病院・航空・銀行",
    detail: "",
    stage: "world",
    column: "right",
    row: 1,
  },
  {
    id: "cloud",
    label: "AWS と Azure",
    detail: "2025年10月",
    stage: "world",
    column: "left",
    row: 2,
  },
  {
    id: "services",
    label: "その上のサービス",
    detail: "",
    stage: "world",
    column: "right",
    row: 2,
  },
];

/** @hime5 portfolio.cascade.cascade-links */
export const cascadeLinks: readonly CascadeLink[] = [
  { source: "allnet", target: "arcade", label: "オンライン" },
  { source: "nichirei", target: "kfc", label: "食品物流" },
  { source: "askul", target: "muji", label: "物流の委託" },
  { source: "asahi", target: "pb", label: "製造の委託" },
  { source: "asahi", target: "kirin", label: "注文が殺到" },
  { source: "crowdstrike", target: "windows", label: "更新" },
  { source: "windows", target: "hospital", label: "" },
  { source: "cloud", target: "services", label: "" },
];

const directionOf = (source: CascadeNode, target: CascadeNode): LinkDirection => {
  if (source.column === target.column) {
    return "down";
  }
  if (source.stage === target.stage && source.row === target.row) {
    return "across";
  }
  return "down-across";
};

const nodeOf = (id: string): Option.Option<CascadeNode> =>
  pipe(
    cascadeNodes,
    Arr.findFirst((node) => node.id === id),
  );

export const linkDirection = (link: CascadeLink): LinkDirection =>
  pipe(
    Option.all([nodeOf(link.source), nodeOf(link.target)]),
    Option.map(([source, target]) => directionOf(source, target)),
    Option.getOrElse((): LinkDirection => "across"),
  );

const childrenOf = (id: string): readonly string[] =>
  pipe(
    cascadeLinks,
    Arr.filter(({ source }) => source === id),
    Arr.map(({ target }) => target),
  );

const isRoot = (id: string): boolean =>
  pipe(
    cascadeLinks,
    Arr.every(({ target }) => target !== id),
  );

/** @hime5 portfolio.entry.cascade.depth */
type Depth = readonly [string, number];

const walk = (id: string, depth: number): readonly Depth[] => {
  const below = pipe(
    childrenOf(id),
    Arr.flatMap((child) => walk(child, depth + NEXT)),
  );
  return [[id, depth], ...below];
};

const stageIndex = (stage: string): number =>
  pipe(
    stages,
    Arr.findFirstIndex(({ id }) => id === stage),
    Option.getOrElse(() => FIRST_STAGE),
  );

const delaysOfRoot = (node: CascadeNode): readonly Depth[] => {
  const start = stageIndex(node.stage) * STAGE_GAP;
  return pipe(
    walk(node.id, ORIGIN_DEPTH),
    Arr.map(([id, depth]): Depth => [id, start + depth * HOP_GAP]),
  );
};

const rootDelays = (): StopDelays =>
  pipe(
    cascadeNodes,
    Arr.filter(({ id }) => isRoot(id)),
    Arr.flatMap(delaysOfRoot),
    Rec.fromEntries,
  );

const originDelays = (origin: string): StopDelays =>
  pipe(
    walk(origin, ORIGIN_DEPTH),
    Arr.map(([id, depth]): Depth => [id, depth * HOP_GAP]),
    Rec.fromEntries,
  );

export const stopDelays = (state: CascadeState): StopDelays => {
  if (state.status === "running") {
    return {};
  }
  if (state.status === "playing") {
    return rootDelays();
  }
  return originDelays(state.origin);
};

export const roundOf = (state: CascadeState): number => {
  if (state.status === "running") {
    return ORIGIN_DEPTH;
  }
  return state.round;
};

export const clicked =
  (id: string) =>
  (state: CascadeState): CascadeState => {
    if (Rec.has(stopDelays(state), id)) {
      return RUNNING;
    }
    return { status: "stopped", origin: id, round: roundOf(state) + NEXT };
  };

export const started = (state: CascadeState): CascadeState => {
  if (state.status === "running") {
    return { status: "playing", round: FIRST_ROUND };
  }
  return state;
};

export const replayed = (state: CascadeState): CascadeState => ({
  status: "playing",
  round: roundOf(state) + NEXT,
});
