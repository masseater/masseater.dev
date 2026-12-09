import { Array as Arr, Option, Record as Rec, pipe } from "effect";

import { cascadeNodes, linkDirection, stages, stopDelays } from "#/entry/cascade.ts";
import type {
  CascadeLink,
  CascadeNode,
  CascadeState,
  Column,
  StopDelays,
} from "#/entry/cascade.ts";

import {
  FLOW_HEIGHT,
  ROW_HEIGHT,
  STAGE_HEADER,
  STAGE_WIDTH,
  stageHeight,
  stageTops,
} from "./cascade-frame.ts";

/** @hime5 portfolio.entry.cascade-layout.status */
export type Status = "running" | "stopped";

/** @hime5 portfolio.entry.cascade-layout.box */
export type Box = Readonly<{ x: number; y: number; width: number; height: number }>;

/** @hime5 portfolio.entry.cascade-layout.stage-box */
export type StageBox = Readonly<{ id: string; label: string; box: Box }>;

/** @hime5 portfolio.entry.cascade-layout.service-box */
export type ServiceBox = Readonly<{ node: CascadeNode; box: Box; status: Status; delay: number }>;

/** @hime5 portfolio.entry.cascade-layout.point */
export type Point = Readonly<{ x: number; y: number }>;

/** @hime5 portfolio.entry.cascade-layout.edge-shape */
export type EdgeShape = Readonly<{
  link: CascadeLink;
  path: string;
  label: Point;
  status: Status;
  delay: number;
}>;

/** @hime5 portfolio.cascade-layout.node-width */
const NODE_WIDTH = 160;

/** @hime5 portfolio.cascade-layout.node-height */
const NODE_HEIGHT = 56;

/** @hime5 portfolio.cascade-layout.half */
const HALF = 2;

/** @hime5 portfolio.cascade-layout.percent */
const PERCENT = 100;

/** @hime5 portfolio.cascade-layout.corner */
const CORNER = 8;

/** @hime5 portfolio.cascade-layout.no-delay */
const NO_DELAY = 0;

/** @hime5 portfolio.cascade-layout.origin */
const ORIGIN = 0;

/** @hime5 portfolio.cascade-layout.column-x */
const columnX = { left: 16, right: 276 } as const satisfies Record<Column, number>;

const stageTopOf = (stage: string): number =>
  pipe(
    stages,
    Arr.findFirstIndex(({ id }) => id === stage),
    Option.flatMap((index) => Arr.get(stageTops, index)),
    Option.getOrElse(() => ORIGIN),
  );

const boxOf = (node: CascadeNode): Box => ({
  x: columnX[node.column],
  y: stageTopOf(node.stage) + STAGE_HEADER + node.row * ROW_HEIGHT,
  width: NODE_WIDTH,
  height: NODE_HEIGHT,
});

const delayOf = (delays: StopDelays, id: string): Option.Option<number> => Rec.get(delays, id);

const statusOf = (delay: Option.Option<number>): Status =>
  Option.match(delay, { onNone: () => "running", onSome: () => "stopped" });

const percent = (value: number, total: number): string => `${(value / total) * PERCENT}%`;

/** @stability experimental */
export const placement = ({ x, y, width, height }: Box): Readonly<Record<string, string>> => ({
  left: percent(x, STAGE_WIDTH),
  top: percent(y, FLOW_HEIGHT),
  width: percent(width, STAGE_WIDTH),
  height: percent(height, FLOW_HEIGHT),
});

/**
 * @hime5 portfolio.cascade-layout.stage-boxes
 * @stability experimental
 */
export const stageBoxes: readonly StageBox[] = pipe(
  stages,
  Arr.zip(stageTops),
  Arr.map(([stage, top]) => ({
    id: stage.id,
    label: stage.label,
    box: { x: ORIGIN, y: top, width: STAGE_WIDTH, height: stageHeight(stage.rows) },
  })),
);

/** @stability experimental */
export const serviceBoxes = (state: CascadeState): readonly ServiceBox[] => {
  const delays = stopDelays(state);
  return pipe(
    cascadeNodes,
    Arr.map((node) => {
      const delay = delayOf(delays, node.id);
      return {
        node,
        box: boxOf(node),
        status: statusOf(delay),
        delay: Option.getOrElse(delay, () => NO_DELAY),
      };
    }),
  );
};

const nodeBox = (id: string): Option.Option<Box> =>
  pipe(
    cascadeNodes,
    Arr.findFirst((node) => node.id === id),
    Option.map(boxOf),
  );

const bottom = ({ x, y, width, height }: Box): Point => ({ x: x + width / HALF, y: y + height });

const top = ({ x, y, width }: Box): Point => ({ x: x + width / HALF, y });

const right = ({ x, y, width, height }: Box): Point => ({ x: x + width, y: y + height / HALF });

const left = ({ x, y, height }: Box): Point => ({ x, y: y + height / HALF });

const middle = (from: Point, to: Point): Point => ({
  x: (from.x + to.x) / HALF,
  y: (from.y + to.y) / HALF,
});

/** @hime5 portfolio.entry.cascade-layout.route */
type Route = Readonly<{ path: string; label: Point }>;

const straight = (from: Point, to: Point): Route => ({
  path: `M${from.x},${from.y}L${to.x},${to.y}`,
  label: middle(from, to),
});

const bent = (from: Point, to: Point): Route => ({
  path: `M${from.x},${from.y}V${to.y - CORNER}Q${from.x},${to.y} ${from.x + CORNER},${to.y}H${to.x}`,
  label: { x: from.x, y: middle(from, to).y },
});

const routeOf = (link: CascadeLink, source: Box, target: Box): Route => {
  const direction = linkDirection(link);
  if (direction === "down") {
    return straight(bottom(source), top(target));
  }
  if (direction === "across") {
    return straight(right(source), left(target));
  }
  return bent(bottom(source), left(target));
};

const edgeShape =
  (delays: StopDelays) =>
  (link: CascadeLink): Option.Option<EdgeShape> =>
    pipe(
      Option.all([nodeBox(link.source), nodeBox(link.target)]),
      Option.map(([source, target]) => {
        const delay = delayOf(delays, link.source);
        return {
          link,
          ...routeOf(link, source, target),
          status: statusOf(delay),
          delay: Option.getOrElse(delay, () => NO_DELAY),
        };
      }),
    );

/** @stability experimental */
export const edgeShapes =
  (links: readonly CascadeLink[]) =>
  (state: CascadeState): readonly EdgeShape[] => {
    const toShape = edgeShape(stopDelays(state));
    return pipe(
      links,
      Arr.flatMap((link) => Option.toArray(toShape(link))),
    );
  };
