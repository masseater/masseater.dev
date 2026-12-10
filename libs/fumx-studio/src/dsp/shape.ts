import { boundsOf, orDefault } from "./number.ts";
import type { Span } from "./number.ts";

/** @hime5 fumx-studio.shape.limit */
const LIMIT = 3;

/** @hime5 fumx-studio.shape.pade */
const PADE = 27;

/** @hime5 fumx-studio.shape.pade-squared */
const PADE_SQUARED = 9;

/** @hime5 fumx-studio.shape.one */
const ONE = 1;

/** @hime5 fumx-studio.shape.step */
const STEP = 1;

/** @hime5 fumx-studio.shape.silent */
const SILENT = 0;

/** @hime5 fumx-studio.shape.first */
const FIRST = 0;

/** @hime5 fumx-studio.shape.next */
const NEXT = 1;

/** @hime5 fumx-studio.shape.tiny */
const TINY = 1e-9;

export const softTanh = (value: number): number => {
  if (value > LIMIT) {
    return ONE;
  }
  if (value < -LIMIT) {
    return -ONE;
  }
  const squared = value * value;
  return (value * (PADE + squared)) / (PADE + PADE_SQUARED * squared);
};

/** @hime5 fumx-studio.dsp.shape.drive-options */
export interface DriveOptions extends Span {
  readonly pre: number;
  readonly post: number;
  readonly bias?: number;
}

export const drive =
  ({ pre, post, bias, ...span }: DriveOptions) =>
  (x: Float32Array): Float32Array => {
    const { start, end } = boundsOf(x.length)(span);
    const offset = orDefault(SILENT)(bias);
    const centre = softTanh(offset);
    for (let index = start; index < end; index += STEP) {
      x[index] = (softTanh((x[index] ?? SILENT) * pre + offset) - centre) * post;
    }
    return x;
  };

/** @hime5 fumx-studio.dsp.shape.point */
export type Point = readonly [time: number, value: number];

const pointAt = (points: readonly Point[], index: number): Point =>
  points[index] ?? [SILENT, SILENT];

const between = (from: Point, to: Point, time: number): number =>
  from[NEXT] + ((to[NEXT] - from[NEXT]) * (time - from[FIRST])) / (to[FIRST] - from[FIRST] || TINY);

export const curve =
  (points: readonly Point[]) =>
  (time: number): number => {
    const first = pointAt(points, FIRST);
    if (time <= first[FIRST]) {
      return first[NEXT];
    }
    for (let index = NEXT; index < points.length; index += STEP) {
      const to = pointAt(points, index);
      if (time < to[FIRST]) {
        return between(pointAt(points, index - NEXT), to, time);
      }
    }
    return pointAt(points, points.length - NEXT)[NEXT];
  };
