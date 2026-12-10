import { Array as Arr, Function as Fn, Option, pipe, Number as Numeric } from "effect";

import { ONE, TAU, ZERO } from "#/consts.ts";

/** @hime5 utsushimi.formants.peak */
export type Peak = readonly [frequency: number, power: number];

/** @hime5 utsushimi.formants.scan */
const SCAN = { from: 150, to: 3600, step: 20, lowest: 190 };

/** @hime5 utsushimi.formants.second */
const SECOND = { gap: 250, floor: 650, ceiling: 3000 };

/** @hime5 utsushimi.formants.arity */
const ARITY = 2;

const power = (coefficients: Float64Array, angle: number): number => {
  let real = ONE;
  let imaginary = ZERO;
  for (let index = ONE; index < coefficients.length; index += ONE) {
    const weight = coefficients[index] ?? ZERO;
    real += weight * Math.cos(index * angle);
    imaginary -= weight * Math.sin(index * angle);
  }
  return ONE / (real * real + imaginary * imaginary);
};

export const formantPeaks: {
  (rate: number): (coefficients: Float64Array) => readonly Peak[];
  (coefficients: Float64Array, rate: number): readonly Peak[];
} = Fn.dual(ARITY, (coefficients: Float64Array, rate: number): readonly Peak[] => {
  const peaks: Peak[] = [];
  let beforeLast = ZERO;
  let last = ZERO;
  for (let frequency = SCAN.from; frequency <= SCAN.to; frequency += SCAN.step) {
    const current = power(coefficients, (TAU * frequency) / rate);
    if (last > beforeLast && last >= current && frequency > SCAN.lowest) {
      peaks.push([frequency - SCAN.step, last]);
    }
    beforeLast = last;
    last = current;
  }
  return peaks;
});

const fitsSecond = (frequency: number, first: number): boolean =>
  Numeric.between(frequency, {
    minimum: Math.max(first + SECOND.gap, SECOND.floor),
    maximum: SECOND.ceiling,
  });

const strongest = (found: Option.Option<Peak>, candidate: Peak): Option.Option<Peak> => {
  if (Option.isSome(found) && found.value[ONE] >= candidate[ONE]) {
    return found;
  }
  return Option.some(candidate);
};

export const secondFormant: {
  (first: number): (peaks: readonly Peak[]) => Option.Option<Peak>;
  (peaks: readonly Peak[], first: number): Option.Option<Peak>;
} = Fn.dual(ARITY, (peaks: readonly Peak[], first: number): Option.Option<Peak> => {
  let best = Option.none<Peak>();
  for (const peak of pipe(
    peaks,
    Arr.filter(([frequency]) => fitsSecond(frequency, first)),
  )) {
    best = strongest(best, peak);
  }
  return best;
});
