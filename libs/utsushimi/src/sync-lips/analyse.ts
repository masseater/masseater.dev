import { Array as Arr, Function as Fn, Option, pipe, Number as Num } from "effect";

import { ONE, TAU, TWO, ZERO } from "#/consts.ts";

import { formantPeaks, secondFormant } from "./formants.ts";
import { linearPrediction } from "./lpc.ts";

/** @hime5 utsushimi.analyse.analysis */
export interface Analysis {
  readonly rms: number;
  readonly crossings: number;
  readonly first: number;
  readonly second: number;
}

/** @hime5 utsushimi.analyse.rate */
const RATE = { target: 11_025, orderPerKilohertz: 1000, orderExtra: 3 };

/** @hime5 utsushimi.analyse.window */
const WINDOW = { emphasis: 0.97, hammingBase: 0.54, hammingSwing: 0.46 };

/** @hime5 utsushimi.analyse.first */
const FIRST = { low: 220, high: 1200, gateShare: 0.6 };

/** @hime5 utsushimi.analyse.arity */
const ARITY = 2;

/** @hime5 utsushimi.analyse.decimation */
export interface Decimation {
  readonly factor: number;
  readonly rate: number;
  readonly length: number;
  readonly order: number;
}

export const decimationOf: {
  (frameLength: number): (sampleRate: number) => Decimation;
  (sampleRate: number, frameLength: number): Decimation;
} = Fn.dual(ARITY, (sampleRate: number, frameLength: number): Decimation => {
  const factor = Math.max(ONE, Math.round(sampleRate / RATE.target));
  const rate = sampleRate / factor;
  return {
    factor,
    rate,
    length: Math.floor(frameLength / factor),
    order: Math.round(rate / RATE.orderPerKilohertz) + RATE.orderExtra,
  };
});

const sample = (samples: Float32Array, index: number): number => samples[index] ?? ZERO;

const crosses = (samples: Float32Array, index: number): boolean =>
  index > ZERO && sample(samples, index) >= ZERO !== sample(samples, index - ONE) >= ZERO;

const loudness = (samples: Float32Array, sampleRate: number): readonly [number, number] => {
  let sum = ZERO;
  let crossings = ZERO;
  for (let index = ZERO; index < samples.length; index += ONE) {
    sum += sample(samples, index) * sample(samples, index);
    crossings += Number(crosses(samples, index));
  }
  return [Math.sqrt(sum / samples.length), (crossings * sampleRate) / (TWO * samples.length)];
};

const average = (samples: Float32Array, start: number, factor: number): number => {
  let sum = ZERO;
  for (let offset = ZERO; offset < factor; offset += ONE) {
    sum += sample(samples, start + offset);
  }
  return sum / factor;
};

const hamming = (index: number, length: number): number =>
  WINDOW.hammingBase - WINDOW.hammingSwing * Math.cos((TAU * index) / (length - ONE));

const shaped = (samples: Float32Array, decimation: Decimation): Float64Array => {
  const output = new Float64Array(decimation.length);
  let previous = ZERO;
  for (let index = ZERO; index < decimation.length; index += ONE) {
    const value = average(samples, index * decimation.factor, decimation.factor);
    output[index] = (value - WINDOW.emphasis * previous) * hamming(index, decimation.length);
    previous = value;
  }
  return output;
};

const inFirstRange = ([frequency]: readonly [number, number]): boolean =>
  Num.between(frequency, { minimum: FIRST.low, maximum: FIRST.high });

const formantPair = (signal: Float64Array, decimation: Decimation): readonly [number, number] =>
  pipe(
    linearPrediction(signal, decimation.order),
    Option.map(formantPeaks(decimation.rate)),
    Option.flatMap((peaks) =>
      pipe(
        Arr.findFirst(peaks, inFirstRange),
        Option.map(([first]): readonly [number, number] => [
          first,
          Option.match(secondFormant(peaks, first), {
            onNone: () => ZERO,
            onSome: ([second]) => second,
          }),
        ]),
      ),
    ),
    Option.getOrElse((): readonly [number, number] => [ZERO, ZERO]),
  );

/** @hime5 utsushimi.analyse.frame */
export interface Frame {
  readonly samples: Float32Array;
  readonly sampleRate: number;
  readonly gate: number;
}

export const analyseFrame = ({ samples, sampleRate, gate }: Frame): Analysis => {
  const decimation = decimationOf(sampleRate, samples.length);
  const [rms, crossings] = loudness(samples, sampleRate);
  const signal = shaped(samples, decimation);
  if (rms <= gate * FIRST.gateShare) {
    return { rms, crossings, first: ZERO, second: ZERO };
  }
  const [first, second] = formantPair(signal, decimation);
  return { rms, crossings, first, second };
};
