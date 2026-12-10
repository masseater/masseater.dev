import { SAMPLE_RATE } from "@masseater.dev/fumx-studio/dsp";

import type { Life } from "./context.ts";

/** @hime5 ai-produced.sweep.control-rate */
const CONTROL_RATE = 16;

/** @hime5 ai-produced.sweep.spill */
const SPILL = 2;

/** @hime5 ai-produced.sweep.one */
const ONE = 1;

/** @hime5 ai-produced.sweep.half */
const HALF = 0.5;

/** @hime5 ai-produced.sweep.two */
const TWO = 2;

/** @hime5 ai-produced.sweep.pluck */
const PLUCK = { floor: 170, depth: 1500, decay: 0.065 };

/** @hime5 ai-produced.sweep.swell */
const SWELL = { floor: 150, depth: 1700, curve: 1.4 };

/** @hime5 ai-produced.sweep.wobble */
const WOBBLE = { floor: 190, depth: 1500 };

/** @hime5 ai-produced.sweep.rise */
const RISE = { floor: 240, depth: 2600 };

/** @hime5 ai-produced.sweep.fall */
const FALL = { floor: 150, depth: 1900 };

/** @hime5 ai-produced.life-is-but-a.sweep.shape */
interface Shape {
  readonly amount: number;
  readonly elapsed: number;
  readonly duration: number;
  readonly period: number;
}

const pluck = ({ amount, elapsed }: Shape): number =>
  PLUCK.floor + PLUCK.depth * amount * Math.exp(-elapsed / PLUCK.decay);

const swell = ({ amount, elapsed, duration }: Shape): number =>
  SWELL.floor +
  SWELL.depth * amount * Math.sin(Math.PI * Math.min(ONE, elapsed / duration)) ** SWELL.curve;

const wobble = ({ amount, elapsed, period }: Shape): number =>
  WOBBLE.floor +
  WOBBLE.depth * amount * (HALF - HALF * Math.cos((TWO * Math.PI * elapsed) / period));

const rise = ({ amount, elapsed, duration }: Shape): number =>
  RISE.floor + RISE.depth * amount * (elapsed / duration) * (elapsed / duration);

const fall = ({ amount, elapsed, duration }: Shape): number =>
  FALL.floor + FALL.depth * amount * (ONE - Math.min(ONE, elapsed / duration)) ** TWO;

/** @hime5 ai-produced.sweep.shapes */
const SHAPES: readonly ((shape: Shape) => number)[] = [pluck, swell, wobble, rise];

/** @hime5 ai-produced.life-is-but-a.sweep.sweep */
export interface Sweep {
  readonly shape: number;
  readonly amount: number;
  readonly period: number;
  readonly from: number;
  readonly to: number;
  readonly duration: number;
}

export const sweepOf =
  (life: Life) =>
  ({ shape, amount, from, to, duration, ...sweep }: Sweep): void => {
    const first = Math.floor(from / CONTROL_RATE);
    const last = Math.floor(to / CONTROL_RATE);
    const cutoffAt = SHAPES[shape] ?? fall;
    const period = life.grid.sixteenth * sweep.period;
    for (let index = first; index <= last + SPILL && index < life.cutoffs.length; index += ONE) {
      const elapsed = ((index - first) * CONTROL_RATE) / SAMPLE_RATE;
      life.cutoffs[index] = cutoffAt({ amount, elapsed, duration, period });
    }
  };
