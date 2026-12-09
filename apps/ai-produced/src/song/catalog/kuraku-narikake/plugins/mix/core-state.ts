import { SAMPLE_RATE, decibels } from "@masseater.dev/fumx-studio/dsp";
import type { Blocks } from "@masseater.dev/fumx-studio/live";
import { onePole, smoothingOf } from "@masseater.dev/fumx-studio/studio";
import { Array as Arr, Schema, pipe, Number as Num } from "effect";

import { KIND, designed } from "./coefficients.ts";
import type { Coefficients } from "./coefficients.ts";
import { MASTERING } from "./mastering.ts";

/** @hime5 ai-produced.core-state.one */
const ONE = 1;

/** @hime5 ai-produced.core-state.two */
const TWO = 2;

/** @hime5 ai-produced.core-state.bands */
const BANDS = 3;

/** @hime5 ai-produced.core-state.state-slots */
const STATE_SLOTS = 256;

/** @hime5 ai-produced.core-state.envelopes */
const ENVELOPES = 8;

/** @hime5 ai-produced.core-state.silent */
const SILENT = 0;

/** @hime5 ai-produced.core-state.cursor */
const CURSOR = { position: 0, sideLow: 1, size: 2 } as const;

/** @hime5 ai-produced.kuraku-narikake.core-state.curves-schema */
export const CurvesSchema = Schema.Struct({
  drum: Schema.instanceOf(Float32Array),
  low: Schema.instanceOf(Float32Array),
  mid: Schema.instanceOf(Float32Array),
  high: Schema.instanceOf(Float32Array),
  limit: Schema.instanceOf(Float32Array),
});

export type MasterCurves = typeof CurvesSchema.Type;

/** @hime5 ai-produced.kuraku-narikake.core-state.gains */
export interface Gains {
  readonly left: Float32Array;
  readonly right: Float32Array;
}

/** @hime5 ai-produced.kuraku-narikake.core-state.buffers */
export interface Buffers {
  readonly drumLeft: Float32Array;
  readonly drumRight: Float32Array;
  readonly left: Float32Array;
  readonly right: Float32Array;
  readonly rampLeft: Float32Array;
  readonly rampRight: Float32Array;
  readonly mid: Float32Array;
  readonly side: Float32Array;
  readonly bands: readonly [
    readonly [Float32Array, Float32Array, Float32Array],
    readonly [Float32Array, Float32Array, Float32Array],
  ];
  readonly scratch: Float32Array;
}

/** @hime5 ai-produced.kuraku-narikake.core-state.filters */
export interface Filters {
  readonly highPass: Coefficients;
  readonly eq: readonly Coefficients[];
  readonly lowFirst: Coefficients;
  readonly highFirst: Coefficients;
  readonly lowSecond: Coefficients;
  readonly highSecond: Coefficients;
  readonly allPass: Coefficients;
}

/** @hime5 ai-produced.kuraku-narikake.core-state.smoothing */
export interface Smoothing {
  readonly attack: number;
  readonly release: number;
}

/** @hime5 ai-produced.kuraku-narikake.core-state.core */
export interface Core {
  readonly frames: number;
  readonly drums: readonly boolean[];
  readonly tape: Blocks;
  readonly curves: MasterCurves;
  readonly gains: Gains;
  readonly buffers: Buffers;
  readonly filters: Filters;
  readonly mono: number;
  readonly drum: Smoothing & Readonly<{ highPass: number; threshold: number; makeup: number }>;
  readonly bands: readonly Smoothing[];
  readonly step: number;
  readonly cursor: Float64Array;
  readonly state: Float64Array;
  readonly envelopes: Float64Array;
}

const buffer = (): Float32Array => new Float32Array(MASTERING.block);

const triple = (): readonly [Float32Array, Float32Array, Float32Array] => [
  buffer(),
  buffer(),
  buffer(),
];

const heldCurve = (length: number): Float32Array<ArrayBuffer> => new Float32Array(length).fill(ONE);

export const curvesFor = (frames: number): MasterCurves => {
  const length = Math.ceil(frames / MASTERING.every) + TWO;
  return {
    drum: heldCurve(length),
    low: heldCurve(length),
    mid: heldCurve(length),
    high: heldCurve(length),
    limit: heldCurve(Math.ceil(frames / MASTERING.limit.every) + TWO),
  };
};

const filtersOf = (): Filters => {
  const { low, high } = MASTERING.crossover;
  const resonance = MASTERING.butterworth;
  return {
    highPass: designed({ kind: KIND.hp, hertz: MASTERING.highPass, resonance }),
    eq: pipe(
      MASTERING.eq,
      Arr.map((band) => designed(band)),
    ),
    lowFirst: designed({ kind: KIND.lp, hertz: low, resonance }),
    highFirst: designed({ kind: KIND.hp, hertz: low, resonance }),
    lowSecond: designed({ kind: KIND.lp, hertz: high, resonance }),
    highSecond: designed({ kind: KIND.hp, hertz: high, resonance }),
    allPass: designed({ kind: KIND.ap, hertz: high, resonance }),
  };
};

/** @hime5 ai-produced.kuraku-narikake.core-state.core-setup */
export interface CoreSetup {
  readonly frames: number;
  readonly drums: readonly boolean[];
  readonly tape: Blocks;
  readonly curves: MasterCurves;
}

export const coreOf = ({ frames, drums, tape, curves }: CoreSetup): Core => ({
  frames,
  drums,
  tape,
  curves,
  gains: {
    left: new Float32Array(drums.length).fill(ONE),
    right: new Float32Array(drums.length).fill(ONE),
  },
  buffers: {
    drumLeft: buffer(),
    drumRight: buffer(),
    left: buffer(),
    right: buffer(),
    rampLeft: buffer(),
    rampRight: buffer(),
    mid: buffer(),
    side: buffer(),
    bands: [triple(), triple()],
    scratch: buffer(),
  },
  filters: filtersOf(),
  mono: onePole(MASTERING.monoBelow),
  drum: {
    attack: smoothingOf(MASTERING.drum.attack),
    release: smoothingOf(MASTERING.drum.release),
    highPass: onePole(MASTERING.drum.sidechainHighPass),
    threshold: decibels(MASTERING.drum.threshold),
    makeup: decibels(MASTERING.drum.makeup),
  },
  bands: pipe(
    MASTERING.bands,
    Arr.take(BANDS),
    Arr.map((band) => ({ attack: smoothingOf(band.attack), release: smoothingOf(band.release) })),
  ),
  step: ONE / (MASTERING.slew * SAMPLE_RATE),
  cursor: new Float64Array(CURSOR.size),
  state: new Float64Array(STATE_SLOTS),
  envelopes: new Float64Array(ENVELOPES),
});

export const positionOf = (core: Core): number => core.cursor[CURSOR.position] ?? SILENT;

export const advance =
  (frames: number) =>
  (core: Core): void => {
    core.cursor[CURSOR.position] = positionOf(core) + frames;
  };

export const sideLowOf = (core: Core): number => core.cursor[CURSOR.sideLow] ?? SILENT;

export const keepSideLow =
  (value: number) =>
  (core: Core): void => {
    core.cursor[CURSOR.sideLow] = value;
  };

export const seek =
  (frame: number) =>
  (core: Core): void => {
    core.state.fill(SILENT);
    core.envelopes.fill(SILENT);
    keepSideLow(SILENT)(core);
    core.cursor[CURSOR.position] = Num.clamp(Math.round(frame), {
      minimum: SILENT,
      maximum: core.frames,
    });
  };
