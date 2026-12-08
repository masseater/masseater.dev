import { Array as Arr, pipe } from "effect";

import { stages } from "#/shared/entry/model/cascade.ts";

/** @hime5 portfolio.cascade-frame.stage-width */
export const STAGE_WIDTH = 452;

/** @hime5 portfolio.cascade-frame.stage-header */
export const STAGE_HEADER = 40;

/** @hime5 portfolio.cascade-frame.row-height */
export const ROW_HEIGHT = 76;

/** @hime5 portfolio.cascade-frame.stage-gap */
const STAGE_GAP = 24;

/** @hime5 portfolio.cascade-frame.top */
export const TOP = 0;

export const stageHeight = (rows: number): number => STAGE_HEADER + rows * ROW_HEIGHT;

const [stagesBottom, stageOffsets] = pipe(
  stages,
  Arr.mapAccum(TOP, (top, stage) => [top + stageHeight(stage.rows) + STAGE_GAP, top] as const),
);

/** @hime5 portfolio.cascade-frame.flow-height */
export const FLOW_HEIGHT = stagesBottom - STAGE_GAP;

/** @hime5 portfolio.cascade-frame.stage-tops */
export const stageTops = stageOffsets;
