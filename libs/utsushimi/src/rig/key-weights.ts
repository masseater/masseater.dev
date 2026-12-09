import { Array as Arr, Option, pipe, Number as Numeric } from "effect";

import { ONE, ZERO } from "#/consts.ts";
import { Num } from "#/num.ts";
import type { Weights } from "#/weights.ts";

/** @hime5 utsushimi.key-weights.base */
export type Base = readonly (readonly [string, number])[];

/** @hime5 utsushimi.key-weights.axes */
export interface Axes {
  readonly open: number;
  readonly raw: number;
  readonly smile: number;
  readonly sad: number;
  readonly glare: number;
  readonly jito: number;
  readonly shut: number;
}

/** @hime5 utsushimi.key-weights.swap */
const SWAP = { from: 0.38, to: 0.62, tiny: 1e-6, power: 4 };

/** @hime5 utsushimi.key-weights.open-pictures */
const OPEN_PICTURES = new Set(["o20", "o50", "o70", "wide"]);

export const swap = (ratio: number): number => Num.sstep(SWAP.from, SWAP.to, ratio);

/** @hime5 utsushimi.key-weights.span */
interface Span {
  readonly low: readonly [string, number];
  readonly high: readonly [string, number];
  readonly found: boolean;
}

const ratioOf = (span: Span, at: { readonly open: number; readonly minGap: number }): number => {
  if (!span.found) {
    return ZERO;
  }
  return (at.open - span.low[ONE]) / Math.max(span.high[ONE] - span.low[ONE], at.minGap);
};

const mixOf = (low: string, high: string, ratio: number): number => {
  if (low === high) {
    return ZERO;
  }
  return swap(ratio);
};

const spanOf = (base: Base, open: number): Span => {
  const first = Option.getOrElse(Arr.head(base), (): readonly [string, number] => ["", ZERO]);
  const last = Option.getOrElse(Arr.last(base), () => first);
  if (open >= last[ONE]) {
    return { low: last, high: last, found: false };
  }
  const pairs = Arr.zip(base, Arr.drop(base, ONE));
  return pipe(
    pairs,
    Arr.findFirst(([low, high]) =>
      Numeric.between(open, { minimum: low[ONE], maximum: high[ONE] }),
    ),
    Option.match({
      onNone: (): Span => ({ low: first, high: first, found: false }),
      onSome: ([low, high]): Span => ({ low, high, found: true }),
    }),
  );
};

const smileLines = (weights: Weights, axes: Axes): void => {
  if (axes.smile > ZERO) {
    weights.bump("smileClosed", axes.smile * (ONE - axes.raw));
    weights.bump("smileNarrow", axes.smile * axes.raw);
  }
};

const shutClosed = (weights: Weights, amount: number): void => {
  const closed = weights.get("closed");
  if (closed !== ZERO) {
    weights.bump("shut", closed * amount);
    weights.set("closed", closed * (ONE - amount));
  }
};

const lineWeights = (weights: Weights, at: { readonly base: Base; readonly axes: Axes }): void => {
  const { axes } = at;
  const span = spanOf(at.base, axes.open);
  const ratio = ratioOf(span, { open: axes.open, minGap: -Infinity });
  weights.resetAll();
  weights.bump(span.low[ZERO], (ONE - axes.smile) * (ONE - ratio));
  weights.bump(span.high[ZERO], (ONE - axes.smile) * ratio);
  smileLines(weights, axes);
  if (axes.shut > ZERO) {
    shutClosed(weights, axes.shut);
  }
};

const pictureOf = (name: string): string => {
  if (OPEN_PICTURES.has(name)) {
    return "open";
  }
  return name;
};

const baseFrames = (weights: Weights, at: { readonly base: Base; readonly open: number }): void => {
  const span = spanOf(at.base, at.open);
  const ratio = ratioOf(span, { open: at.open, minGap: SWAP.tiny });
  const low = pictureOf(span.low[ZERO]);
  const high = pictureOf(span.high[ZERO]);
  const mix = mixOf(low, high, ratio);
  weights.set(low, weights.get(low) + ONE - mix);
  weights.bump(high, mix);
};

const shutFrames = (weights: Weights, shut: number): void => {
  if (shut > ZERO && weights.get("closed") !== ZERO) {
    shutClosed(weights, swap(shut));
  }
};

const smileFrames = (weights: Weights, axes: Axes): void => {
  if (axes.smile <= ZERO) {
    return;
  }
  const mix = swap(axes.smile);
  const narrow = swap(axes.raw);
  if (mix > ZERO) {
    weights.scaleAll(ONE - mix);
    weights.bump("smileNarrow", mix * narrow);
    weights.bump("smileClosed", mix * (ONE - narrow));
  }
};

const fourth = (value: number): number => value * value * value * value;

const spreadMood = (weights: Weights, at: { readonly axes: Axes; readonly mix: number }): void => {
  const { axes, mix } = at;
  const total = fourth(axes.sad) + fourth(axes.glare) + fourth(axes.jito);
  for (const [name, value] of [
    ["sad", axes.sad],
    ["glare", axes.glare],
    ["jito", axes.jito],
  ] as const) {
    if (value !== ZERO) {
      weights.bump(name, (mix * fourth(value)) / total);
    }
  }
};

const moodFrames = (weights: Weights, axes: Axes): void => {
  const mood = axes.sad + axes.glare + axes.jito;
  if (mood <= ZERO) {
    return;
  }
  const mix = swap(Math.min(mood, ONE));
  if (mix <= ZERO) {
    return;
  }
  weights.scaleAll(ONE - mix);
  spreadMood(weights, { axes, mix });
};

const pictureWeights = (
  weights: Weights,
  at: { readonly base: Base; readonly axes: Axes },
): void => {
  weights.resetAll();
  baseFrames(weights, { base: at.base, open: at.axes.open });
  shutFrames(weights, at.axes.shut);
  smileFrames(weights, at.axes);
  moodFrames(weights, at.axes);
};

/** @hime5 utsushimi.key-weights.key-weights */
export const KeyWeights = { lineWeights, pictureWeights };
