import { Array as Arr, Boolean as Bool, pipe } from "effect";

import { BEATS_PER_BAR, STEPS_PER_BAR } from "#/song/index.ts";

import { TICKS_PER_QUARTER } from "./midi.ts";
import type { Timing } from "./midi.ts";
import type { Plan } from "./plan.ts";
import { scoreOf, voicedOf } from "./score.ts";
import { BLOCK, SAMPLE_RATE, TAIL_SECONDS } from "./units.ts";

/** @hime5 nembrook.render-medley.windows.chunk-bars */
const CHUNK_BARS = 4;

/** @hime5 nembrook.render-medley.windows.pre-bars */
const PRE_BARS = 2;

/** @hime5 nembrook.render-medley.windows.tick-scale */
const TICK_SCALE = 16;

/** @hime5 nembrook.render-medley.windows.fade */
export const FADE = 2048;

/** @hime5 nembrook.render-medley.windows.none */
const NONE = 0;

/** @hime5 nembrook.render-medley.windows.one */
const ONE = 1;

/** @hime5 nembrook.render-medley.windows.seconds-per-minute */
const SECONDS_PER_MINUTE = 60;

/** @hime5 nembrook.render-medley.windows.window */
export interface Window {
  readonly low: number;
  readonly from: number;
  readonly to: number;
  readonly last: boolean;
}

const exactAt = (plan: Plan, bar: number): number =>
  (bar * SAMPLE_RATE * BEATS_PER_BAR * SECONDS_PER_MINUTE) / plan.bpm;

export const sampleAt = (plan: Plan, bar: number): number => Math.round(exactAt(plan, bar));

const originOf = (plan: Plan, window: Window): number =>
  Math.floor(exactAt(plan, window.low) / BLOCK) * BLOCK;

export const timingOf = (plan: Plan, window: Window): Timing => {
  const samplesPerTick =
    (SAMPLE_RATE * SECONDS_PER_MINUTE) / (plan.bpm * TICKS_PER_QUARTER * TICK_SCALE);
  return {
    scale: TICK_SCALE,
    lead: Math.round((exactAt(plan, window.low) - originOf(plan, window)) / samplesPerTick),
  };
};

export const windowsOf = (plan: Plan): readonly Window[] =>
  pipe(
    Arr.range(NONE, Math.ceil(plan.bars / CHUNK_BARS) - ONE),
    Arr.map((index) => {
      const from = index * CHUNK_BARS;
      return {
        low: Math.max(NONE, from - PRE_BARS),
        from,
        to: Math.min(plan.bars, from + CHUNK_BARS),
        last: from + CHUNK_BARS >= plan.bars,
      };
    }),
  );

export const windowPlan = (plan: Plan, window: Window): Plan => {
  const low = window.low * STEPS_PER_BAR;
  const high = window.to * STEPS_PER_BAR;
  return {
    ...plan,
    notes: scoreOf(
      pipe(
        voicedOf(plan.notes),
        Arr.filter((note) => note.start < high && note.start + note.len > low),
        Arr.map((note) => {
          const start = Math.max(note.start, low);
          return {
            track: note.track,
            pitch: note.pitch,
            vel: note.vel,
            start: start - low,
            len: note.start + note.len - start,
          };
        }),
      ),
    ),
    hits: pipe(
      plan.hits,
      Arr.filter((hit) => hit.bar >= window.low && hit.bar < window.to),
      Arr.map((hit) => ({
        track: hit.track,
        step: hit.step,
        vel: hit.vel,
        bar: hit.bar - window.low,
      })),
    ),
  };
};

/** @hime5 nembrook.render-medley.windows.cut */
export interface Cut {
  readonly count: number;
  readonly skip: number;
  readonly length: number;
  readonly body: number;
}

export const cutOf = (plan: Plan, window: Window): Cut => {
  const tail = Math.ceil(SAMPLE_RATE * TAIL_SECONDS);
  const extra = Bool.match(window.last, { onFalse: () => FADE, onTrue: () => tail });
  const skip = sampleAt(plan, window.from) - originOf(plan, window);
  const body = sampleAt(plan, window.to) - sampleAt(plan, window.from);
  return { count: skip + body + extra, skip, length: body + extra, body };
};
