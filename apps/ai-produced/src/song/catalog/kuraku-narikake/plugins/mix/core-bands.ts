import { decibels } from "@masseater.dev/fumx-studio/dsp";

import { interpolated, kneed } from "./core-drums.ts";
import type { Core, Smoothing } from "./core-state.ts";
import { positionOf } from "./core-state.ts";
import { MASTERING } from "./mastering.ts";

/** @hime5 ai-produced.core-bands.one */
const ONE = 1;

/** @hime5 ai-produced.core-bands.two */
const TWO = 2;

/** @hime5 ai-produced.core-bands.decibels */
const DECIBELS = 20;

/** @hime5 ai-produced.core-bands.floor */
const FLOOR = 1e-9;

/** @hime5 ai-produced.core-bands.silent */
const SILENT = 0;

/** @hime5 ai-produced.core-bands.first */
const FIRST = 0;

/** @hime5 ai-produced.core-bands.envelope */
const ENVELOPE = 2;

/** @hime5 ai-produced.core-bands.low */
const LOW = 0;

/** @hime5 ai-produced.core-bands.mid */
const MID = 1;

/** @hime5 ai-produced.core-bands.high */
const HIGH = 2;

/** @hime5 ai-produced.core-bands.bands */
const BANDS = [LOW, MID, HIGH] as const;

type Band = (typeof MASTERING.bands)[number];

/** @hime5 ai-produced.kuraku-narikake.core-bands.triple */
type Triple = readonly [Float32Array, Float32Array, Float32Array];

const gainOf = (envelope: number, band: Band): number => {
  const over = DECIBELS * Math.log10(envelope + FLOOR) - band.threshold;
  const slope = ONE / band.ratio - ONE;
  let reduction = SILENT;
  if (over > band.knee / TWO) {
    reduction = slope * over;
  } else if (over > -band.knee / TWO) {
    reduction = (slope * (over + band.knee / TWO) * (over + band.knee / TWO)) / (TWO * band.knee);
  }
  return decibels(reduction + band.makeup);
};

const followed = ({ attack, release }: Smoothing, envelope: number, level: number): number => {
  if (level > envelope) {
    return attack * envelope + (ONE - attack) * level;
  }
  return release * envelope + (ONE - release) * level;
};

const curvesOf = ({ curves }: Core): Triple => [curves.low, curves.mid, curves.high];

const [lowClipped, midClipped, highClipped] = [
  kneed(MASTERING.bands[LOW].clip),
  kneed(MASTERING.bands[MID].clip),
  kneed(MASTERING.bands[HIGH].clip),
] as const;

const masterClipped = kneed(MASTERING.clip);

const detected = (core: Core, [index, offset, window]: readonly [number, number, number]): void => {
  const [left, right] = core.buffers.bands;
  const curves = curvesOf(core);
  for (const band of BANDS) {
    const slot = ENVELOPE + band;
    const envelope = core.envelopes[slot] ?? SILENT;
    if (offset === SILENT) {
      curves[band][window + ONE] = gainOf(envelope, MASTERING.bands[band]);
    }
    const level = Math.max(
      Math.abs(left[band][index] ?? SILENT),
      Math.abs(right[band][index] ?? SILENT),
    );
    core.envelopes[slot] = followed(core.bands[band] ?? core.drum, envelope, level);
  }
};

const summed = (
  [low, mid, high]: Triple,
  index: number,
  [lowGain, midGain, highGain]: readonly [number, number, number],
): number =>
  masterClipped(
    (lowClipped((low[index] ?? SILENT) * lowGain) +
      midClipped((mid[index] ?? SILENT) * midGain) +
      highClipped((high[index] ?? SILENT) * highGain)) *
      MASTERING.gain,
  );

const gainsAt = (
  core: Core,
  window: number,
  fraction: number,
): readonly [number, number, number] => {
  const [low, mid, high] = curvesOf(core);
  return [
    interpolated(low)(window, fraction),
    interpolated(mid)(window, fraction),
    interpolated(high)(window, fraction),
  ];
};

const frameBanded = (core: Core, index: number, detect: boolean): void => {
  const [left, right] = core.buffers.bands;
  const at = positionOf(core) + index;
  const window = Math.trunc(at / MASTERING.every);
  const offset = at - window * MASTERING.every;
  if (detect) {
    detected(core, [index, offset, window]);
  }
  const gains = gainsAt(core, window, offset / MASTERING.every);
  core.buffers.left[index] = summed(left, index, gains);
  core.buffers.right[index] = summed(right, index, gains);
};

/** @hime5 ai-produced.kuraku-narikake.core-bands.banding */
export interface Banding {
  readonly frames: number;
  readonly detect: boolean;
}

export const banded =
  ({ frames, detect }: Banding) =>
  (core: Core): void => {
    for (let index = FIRST; index < frames; index += ONE) {
      frameBanded(core, index, detect);
    }
  };
