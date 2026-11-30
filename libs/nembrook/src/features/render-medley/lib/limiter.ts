import { Boolean as Bool } from "effect";

export type Channel = Float32Array<ArrayBuffer>;

export type Stereo = readonly [Channel, Channel];

const NONE = 0;
const ONE = 1;

export interface LimiterSettings {
  readonly gain: number;
  readonly ceiling: number;
  readonly lookahead: number;
}

export const MASTER_LIMITER: LimiterSettings = { gain: 1.8, ceiling: 0.85, lookahead: 441 };

const reductionNeeded = (left: Channel, right: Channel, settings: LimiterSettings): Channel => {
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

const levelAt = (need: Channel, index: number): number => need[index] ?? ONE;

const startsBlock = (index: number, width: number): boolean => index % width === NONE;

const prefixMinima = (need: Channel, width: number): Channel => {
  const minima = new Float32Array(need.length);
  for (let index = NONE; index < need.length; index += ONE) {
    minima[index] = Bool.match(startsBlock(index, width), {
      onFalse: () => Math.min(levelAt(minima, index - ONE), levelAt(need, index)),
      onTrue: () => levelAt(need, index),
    });
  }
  return minima;
};

const suffixMinima = (need: Channel, width: number): Channel => {
  const minima = new Float32Array(need.length);
  for (let index = need.length - ONE; index >= NONE; index -= ONE) {
    minima[index] = Bool.match(startsBlock(index + ONE, width) || index === need.length - ONE, {
      onFalse: () => Math.min(levelAt(minima, index + ONE), levelAt(need, index)),
      onTrue: () => levelAt(need, index),
    });
  }
  return minima;
};

const windowMinimum = (need: Channel, lookahead: number): Channel => {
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

const smoothed = (minimum: Channel, lookahead: number): Channel => {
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

const applied = (channel: Channel, gain: Channel, scale: number): Channel =>
  Float32Array.from(channel, (value, index) => value * scale * (gain[index] ?? ONE));

export const limit = (channels: Stereo, settings: LimiterSettings): Stereo => {
  const [left, right] = channels;
  const gain = smoothed(
    windowMinimum(reductionNeeded(left, right, settings), settings.lookahead),
    settings.lookahead,
  );
  return [applied(left, gain, settings.gain), applied(right, gain, settings.gain)];
};
