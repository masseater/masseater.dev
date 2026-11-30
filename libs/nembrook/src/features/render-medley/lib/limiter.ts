import { Boolean as Bool } from "effect";

const NONE = 0;
const ONE = 1;

export interface LimiterSettings {
  readonly gain: number;
  readonly ceiling: number;
  readonly lookahead: number;
}

export const MASTER_LIMITER: LimiterSettings = { gain: 1.8, ceiling: 0.85, lookahead: 441 };

const reductionNeeded = (
  left: Float32Array,
  right: Float32Array,
  settings: LimiterSettings,
): Float32Array => {
  const need = new Float32Array(left.length).fill(ONE);
  for (let index = NONE; index < left.length; index += ONE) {
    const level =
      Math.max(Math.abs(left[index] ?? NONE), Math.abs(right[index] ?? NONE)) * settings.gain;
    if (level > settings.ceiling) {
      need[index] = settings.ceiling / level;
    }
  }
  return need;
};

const levelAt = (need: Float32Array, index: number): number => need[index] ?? ONE;

const startsBlock = (index: number, width: number): boolean => index % width === NONE;

const prefixMinima = (need: Float32Array, width: number): Float32Array => {
  const minima = new Float32Array(need.length);
  for (let index = NONE; index < need.length; index += ONE) {
    minima[index] = Bool.match(startsBlock(index, width), {
      onFalse: () => Math.min(levelAt(minima, index - ONE), levelAt(need, index)),
      onTrue: () => levelAt(need, index),
    });
  }
  return minima;
};

const suffixMinima = (need: Float32Array, width: number): Float32Array => {
  const minima = new Float32Array(need.length);
  for (let index = need.length - ONE; index >= NONE; index -= ONE) {
    minima[index] = Bool.match(startsBlock(index + ONE, width) || index === need.length - ONE, {
      onFalse: () => Math.min(levelAt(minima, index + ONE), levelAt(need, index)),
      onTrue: () => levelAt(need, index),
    });
  }
  return minima;
};

const windowMinimum = (need: Float32Array, lookahead: number): Float32Array => {
  const width = lookahead + ONE;
  const prefix = prefixMinima(need, width);
  const suffix = suffixMinima(need, width);
  const last = need.length - ONE;
  return need.map((level, index) => {
    const end = Math.min(index + lookahead, last);
    return Bool.match(Math.floor(index / width) === Math.floor(end / width), {
      onFalse: () => Math.min(level, levelAt(suffix, index), levelAt(prefix, end)),
      onTrue: () => Math.min(level, levelAt(suffix, index)),
    });
  });
};

const smoothed = (minimum: Float32Array, lookahead: number): Float32Array => {
  const gain = new Float32Array(minimum.length);
  let total = NONE;
  for (let index = NONE; index < minimum.length; index += ONE) {
    total += minimum[index] ?? ONE;
    if (index >= lookahead) {
      total -= minimum[index - lookahead] ?? ONE;
    }
    gain[index] = total / Math.min(index + ONE, lookahead);
  }
  return gain;
};

const applied = (channel: Float32Array, gain: Float32Array, scale: number): Float32Array =>
  channel.map((value, index) => value * scale * (gain[index] ?? ONE));

export const limit = (
  channels: readonly [Float32Array, Float32Array],
  settings: LimiterSettings,
): readonly [Float32Array, Float32Array] => {
  const [left, right] = channels;
  const gain = smoothed(
    windowMinimum(reductionNeeded(left, right, settings), settings.lookahead),
    settings.lookahead,
  );
  return [applied(left, gain, settings.gain), applied(right, gain, settings.gain)];
};
