/** @hime5 nembrook.render-medley.limiter.channel */
export type Channel = Float32Array<ArrayBuffer>;

/** @hime5 nembrook.render-medley.limiter.stereo */
export type Stereo = readonly [Channel, Channel];

/** @hime5 nembrook.limiter.none */
const NONE = 0;

/** @hime5 nembrook.limiter.one */
const ONE = 1;

/** @hime5 nembrook.render-medley.limiter.limiter-settings */
export interface LimiterSettings {
  readonly gain: number;
  readonly ceiling: number;
  readonly lookahead: number;
}

/** @hime5 nembrook.limiter.master-limiter */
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

const prefixMinima = (need: Channel, width: number): Channel => {
  const minima = new Float32Array(need.length);
  let running = ONE;
  for (let index = NONE; index < need.length; index += ONE) {
    const level = need[index] ?? ONE;
    if (index % width === NONE || level < running) {
      running = level;
    }
    minima[index] = running;
  }
  return minima;
};

const suffixMinima = (need: Channel, width: number): Channel => {
  const minima = new Float32Array(need.length);
  let running = ONE;
  for (let index = need.length - ONE; index >= NONE; index -= ONE) {
    const level = need[index] ?? ONE;
    if ((index + ONE) % width === NONE || index === need.length - ONE || level < running) {
      running = level;
    }
    minima[index] = running;
  }
  return minima;
};

/** @hime5 nembrook.render-medley.limiter.minima */
interface Minima {
  readonly need: Channel;
  readonly prefix: Channel;
  readonly suffix: Channel;
  readonly lookahead: number;
}

const lowestAt = (minima: Minima, index: number): number => {
  const width = minima.lookahead + ONE;
  const end = Math.min(index + minima.lookahead, minima.need.length - ONE);
  const own = Math.min(minima.need[index] ?? ONE, minima.suffix[index] ?? ONE);
  if (Math.floor(index / width) === Math.floor(end / width)) {
    return own;
  }
  return Math.min(own, minima.prefix[end] ?? ONE);
};

const windowMinimum = (need: Channel, lookahead: number): Channel => {
  const width = lookahead + ONE;
  const minima = {
    need,
    prefix: prefixMinima(need, width),
    suffix: suffixMinima(need, width),
    lookahead,
  };
  const minimum = new Float32Array(need.length);
  for (let index = NONE; index < need.length; index += ONE) {
    minimum[index] = lowestAt(minima, index);
  }
  return minimum;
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

const applied = (channel: Channel, gain: Channel, scale: number): Channel => {
  const out = new Float32Array(channel.length);
  for (let index = NONE; index < channel.length; index += ONE) {
    out[index] = (channel[index] ?? NONE) * scale * (gain[index] ?? ONE);
  }
  return out;
};

export const limit = (channels: Stereo, settings: LimiterSettings): Stereo => {
  const [left, right] = channels;
  const gain = smoothed(
    windowMinimum(reductionNeeded(left, right, settings), settings.lookahead),
    settings.lookahead,
  );
  return [applied(left, gain, settings.gain), applied(right, gain, settings.gain)];
};
