import { Predicate } from "effect";

/** @hime5 fumx-studio.number.sample-rate */
export const SAMPLE_RATE = 44_100;

/** @hime5 fumx-studio.number.zero */
const ZERO = 0;

/** @hime5 fumx-studio.number.octave */
const OCTAVE = 12;

/** @hime5 fumx-studio.number.two */
const TWO = 2;

/** @hime5 fumx-studio.number.decibel-step */
const DECIBEL_STEP = 20;

/** @hime5 fumx-studio.number.ten */
const TEN = 10;

export const orDefault =
  (fallback: number) =>
  (value?: number): number => {
    const given = value ?? ZERO;
    if (given === ZERO || Number.isNaN(given)) {
      return fallback;
    }
    return given;
  };

/** @hime5 fumx-studio.dsp.number.span */
export interface Span {
  readonly from?: number;
  readonly to?: number;
}

/** @hime5 fumx-studio.dsp.number.bounds */
export interface Bounds {
  readonly start: number;
  readonly end: number;
}

export const boundsOf =
  (length: number) =>
  ({ from, to }: Span): Bounds => ({ start: orDefault(ZERO)(from), end: to ?? length });

export const semitoneRatio = (semitones: number): number => TWO ** (semitones / OCTAVE);

export const decibels = (level: number): number => TEN ** (level / DECIBEL_STEP);

export const isGiven = (value?: number): value is number =>
  Predicate.isNotUndefined(value) && value !== ZERO && !Number.isNaN(value);
