import { Array as Arr, Number as Num, Record as Rec, pipe } from "effect";

import type { Fn } from "./fn.ts";
import type { Size } from "./gl.ts";
import type { Frame } from "./renderer.ts";
import { BANDS, POSE_FIELDS, POSE_POINTS, TEXT_ROWS } from "./renderer.ts";

/** @hime5 portfolio.gpu-block.scalar */
const SCALAR = 1;

/** @hime5 portfolio.gpu-block.pair */
const PAIR = 2;

/** @hime5 portfolio.gpu-block.vector */
const VECTOR = 4;

/** @hime5 portfolio.gpu-block.pose-size */
export const POSE_SIZE = POSE_POINTS * POSE_FIELDS;

/** @hime5 portfolio.gpu-block.layout */
const LAYOUT = {
  pose: POSE_SIZE,
  lastPose: POSE_SIZE,
  bands: BANDS,
  textWidth: TEXT_ROWS,
  resolution: PAIR,
  time: SCALAR,
  frame: SCALAR,
  level: SCALAR,
  beat: SCALAR,
  beatCount: SCALAR,
} as const;

type Field = keyof typeof LAYOUT;

const offsetOf = (field: Field): number =>
  pipe(
    Rec.toEntries(LAYOUT),
    Arr.takeWhile(([name]) => name !== field),
    Arr.map(([, length]) => length),
    Num.sumAll,
  );

/** @hime5 portfolio.gpu-block.offsets */
const OFFSETS = pipe(
  LAYOUT,
  Rec.map((_length, field) => offsetOf(field)),
);

/** @hime5 portfolio.gpu-block.used */
const USED = Num.sumAll(Rec.values(LAYOUT));

/** @hime5 portfolio.gpu-block.block-floats */
const BLOCK_FLOATS = Math.ceil(USED / VECTOR) * VECTOR;

/** @hime5 portfolio.gpu-block.block-bytes */
export const BLOCK_BYTES = BLOCK_FLOATS * Float32Array.BYTES_PER_ELEMENT;

export const emptyBlock = (): Float32Array => new Float32Array(BLOCK_FLOATS);

export const fillBlock: Fn<
  Readonly<{ data: Float32Array; frame: Frame; lastPose: Float32Array; size: Size }>,
  Float32Array
> = ({ data, frame, lastPose, size }) => {
  data.set(frame.pose, OFFSETS.pose);
  data.set(lastPose, OFFSETS.lastPose);
  data.set(frame.bands, OFFSETS.bands);
  data.set(size, OFFSETS.resolution);
  data.set([frame.time, frame.frame, frame.level, frame.beat, frame.beatCount], OFFSETS.time);
  return data;
};

export const fillTextWidths: Fn<
  Readonly<{ data: Float32Array; widths: readonly number[] }>,
  void
> = ({ data, widths }) => {
  data.set(pipe(widths, Arr.take(TEXT_ROWS)), OFFSETS.textWidth);
};
