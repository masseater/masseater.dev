import { Array as Arr, Option, Record as Rec, pipe } from "effect";

import { Branch } from "#/branch.ts";
import { ONE, ZERO } from "#/consts.ts";
import { Num } from "#/num.ts";
import type { KeyMouth } from "#/rig/index.ts";
import { VOWELS } from "#/vowels.ts";
import { Weights } from "#/weights.ts";

import type { Voice } from "./vowels.ts";

/** @hime5 utsushimi.mouth-keys.mouth-view */
export type MouthView = KeyMouth;

/** @hime5 utsushimi.mouth-keys.mouth */
export type Mouth = Readonly<Record<string, number>>;

/** @hime5 utsushimi.mouth-keys.mouth-input */
export interface MouthInput {
  readonly dt: number;
  readonly mouth: Option.Option<Mouth>;
  readonly frown: number;
  readonly voice: Voice;
  readonly open: number;
}

/** @hime5 utsushimi.mouth-keys.keys */
const KEYS = {
  closed: "closed",
  frown: "he",
  small: "small",
  wide: "a",
  laugh: "laugh",
  follow: 13,
  tiny: 1e-5,
  frownFrom: 0.25,
  frownTo: 0.8,
  voiceGain: 1.2,
  quiet: 0.01,
  smallUntil: 0.4,
  wideUntil: 0.75,
  wideSpan: 0.35,
  laughSpan: 0.25,
};

/** @hime5 utsushimi.mouth-keys.no-mouth */
const NO_MOUTH: Mouth = { [KEYS.closed]: ONE };

/** @hime5 utsushimi.mouth-keys.open-weights */
interface OpenWeights {
  readonly small: number;
  readonly wide: number;
  readonly laugh: number;
}

const openWeights = (open: number, laughs: boolean): OpenWeights => {
  const amount = Num.clamp(open, ZERO, ONE);
  if (amount < KEYS.smallUntil) {
    return { small: amount / KEYS.smallUntil, wide: ZERO, laugh: ZERO };
  }
  if (amount < KEYS.wideUntil) {
    const ratio = (amount - KEYS.smallUntil) / KEYS.wideSpan;
    return { small: ONE - ratio, wide: ratio, laugh: ZERO };
  }
  if (laughs) {
    const ratio = (amount - KEYS.wideUntil) / KEYS.laughSpan;
    return { small: ZERO, wide: ONE - ratio, laugh: ratio };
  }
  return { small: ZERO, wide: ONE, laugh: ZERO };
};

const opensOnItsOwn = (view: MouthView, mouth: Mouth): boolean =>
  pipe(
    Rec.keys(mouth),
    Arr.some((name) => name !== KEYS.closed && view.has(name) && view.isOpen(name)),
  );

const frown = (
  view: MouthView,
  at: { readonly targets: Weights; readonly frown: number },
): void => {
  if (!view.has(KEYS.frown)) {
    return;
  }
  const amount = Num.sstep(KEYS.frownFrom, KEYS.frownTo, -at.frown);
  if (amount > ZERO) {
    at.targets.scaleAll(ONE - amount);
    at.targets.bump(KEYS.frown, amount);
  }
};

const voicedOf = (voice: Voice): number => {
  let voiced = ZERO;
  for (const vowel of VOWELS) {
    voiced += voice.weights[vowel];
  }
  return voiced;
};

const speak = (
  view: MouthView,
  at: { readonly targets: Weights; readonly volume: number; readonly voice: Voice },
): void => {
  const voiced = voicedOf(at.voice);
  at.targets.scaleAll(ONE - at.volume);
  for (const vowel of VOWELS) {
    if (view.has(vowel)) {
      at.targets.bump(vowel, (at.volume * at.voice.weights[vowel]) / voiced);
    }
  }
};

const open = (view: MouthView, at: { readonly targets: Weights; readonly open: number }): void => {
  const small = Branch.pick(view.has(KEYS.small), KEYS.small, KEYS.wide);
  const weights = openWeights(at.open, view.has(KEYS.laugh));
  at.targets.scaleAll(ONE - Math.min(weights.small + weights.wide + weights.laugh, ONE));
  at.targets.bump(small, weights.small);
  at.targets.bump(KEYS.wide, weights.wide);
  if (weights.laugh !== ZERO) {
    at.targets.bump(KEYS.laugh, weights.laugh);
  }
};

const speaking = (input: MouthInput, volume: number): boolean =>
  volume > KEYS.quiet && voicedOf(input.voice) > KEYS.quiet;

export class MouthKeys {
  readonly #shown = new Map<string, number>();

  public readonly targetsOf = (view: MouthView, input: MouthInput): Weights => {
    const mouth = Option.getOrElse(input.mouth, () => NO_MOUTH);
    const targets = this.#fromExpression(view, { mouth, dt: input.dt });
    frown(view, { targets, frown: input.frown });
    const volume = Num.clamp(input.voice.volume * KEYS.voiceGain, ZERO, ONE);
    if (speaking(input, volume)) {
      speak(view, { targets, volume, voice: input.voice });
    } else if (input.open > KEYS.quiet && !opensOnItsOwn(view, mouth)) {
      open(view, { targets, open: input.open });
    }
    return targets;
  };

  readonly #fromExpression = (
    view: MouthView,
    input: { readonly mouth: Mouth; readonly dt: number },
  ): Weights => {
    const follow = Branch.pick(input.dt > KEYS.tiny, ONE - Math.exp(-input.dt * KEYS.follow), ONE);
    let sum = ZERO;
    for (const name of view.names) {
      const before = this.#shown.get(name) ?? Number(name === KEYS.closed);
      const next =
        before +
        (pipe(
          input.mouth,
          Rec.get(name),
          Option.getOrElse(() => ZERO),
        ) -
          before) *
          follow;
      this.#shown.set(name, next);
      sum += next;
    }
    return this.#normalized(view.names, sum);
  };

  readonly #normalized = (names: readonly string[], sum: number): Weights => {
    const targets = new Weights();
    for (const name of names) {
      targets.set(name, (this.#shown.get(name) ?? ZERO) / (sum || ONE));
    }
    return targets;
  };
}
