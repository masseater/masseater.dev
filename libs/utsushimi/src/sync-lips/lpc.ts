import { Function as Fn, Option } from "effect";

import { ONE, ZERO } from "#/consts.ts";

/** @hime5 utsushimi.lpc.arity */
const ARITY = 2;

/** @hime5 utsushimi.lpc.lpc */
const LPC = { whiten: 1.0001, silence: 1e-9 };

const at = (values: Float64Array, index: number): number => values[index] ?? ZERO;

const lagProduct = (signal: Float64Array, lag: number): number => {
  let sum = ZERO;
  for (let index = lag; index < signal.length; index += ONE) {
    sum += at(signal, index) * at(signal, index - lag);
  }
  return sum;
};

const autocorrelation = (signal: Float64Array, order: number): Float64Array => {
  const result = new Float64Array(order + ONE);
  for (let lag = ZERO; lag <= order; lag += ONE) {
    result[lag] = lagProduct(signal, lag);
  }
  return result;
};

const reflection = (
  coefficients: Float64Array,
  correlation: Float64Array,
  step: number,
): number => {
  let accumulated = at(correlation, step);
  for (let index = ONE; index < step; index += ONE) {
    accumulated += at(coefficients, index) * at(correlation, step - index);
  }
  return accumulated;
};

const reflect = (coefficients: Float64Array, step: number, gain: number): void => {
  const previous = Float64Array.from(coefficients);
  for (let index = ONE; index < step; index += ONE) {
    coefficients[index] = at(previous, index) + gain * at(previous, step - index);
  }
  coefficients[step] = gain;
};

const levinson = (correlation: Float64Array, order: number): Option.Option<Float64Array> => {
  const coefficients = new Float64Array(order + ONE);
  coefficients[ZERO] = ONE;
  let energy = at(correlation, ZERO);
  for (let step = ONE; step <= order; step += ONE) {
    const gain = -reflection(coefficients, correlation, step) / energy;
    reflect(coefficients, step, gain);
    energy *= ONE - gain * gain;
    if (energy <= ZERO) {
      return Option.none();
    }
  }
  return Option.some(coefficients);
};

export const linearPrediction: {
  (order: number): (signal: Float64Array) => Option.Option<Float64Array>;
  (signal: Float64Array, order: number): Option.Option<Float64Array>;
} = Fn.dual(ARITY, (signal: Float64Array, order: number): Option.Option<Float64Array> => {
  const correlation = autocorrelation(signal, order);
  if (at(correlation, ZERO) < LPC.silence) {
    return Option.none();
  }
  correlation[ZERO] = at(correlation, ZERO) * LPC.whiten;
  return levinson(correlation, order);
});
