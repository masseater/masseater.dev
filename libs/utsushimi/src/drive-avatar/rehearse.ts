import { Option, pipe } from "effect";

import { ONE, ZERO } from "#/consts.ts";
import { Num } from "#/num.ts";
import { VOWELS, vowelRecord } from "#/vowels.ts";
import type { Vowel, VowelWeights } from "#/vowels.ts";

import { Hearing } from "./speech.ts";
import { Talk } from "./talk.ts";
import type { Line } from "./talk.ts";
import { SILENT } from "./vowels.ts";
import type { VowelInput } from "./vowels.ts";

/** @hime5 utsushimi.drive-avatar.rehearse.rehearse */
const REHEARSE = {
  millis: 1000,
  beat: 0.5,
  rounds: 10,
  open: 0.85,
  power: 0.6,
};

export const oneHot = (vowel: Vowel): VowelWeights => vowelRecord((each) => Number(each === vowel));

/** @hime5 utsushimi.drive-avatar.rehearse.quiet-input */
export const quietInput: VowelInput = {
  weights: SILENT,
  volume: ZERO,
  voiced: ONE,
  loud: Option.none(),
};

const sayInput = (vowel: Vowel, volume: number): VowelInput => ({
  weights: oneHot(vowel),
  volume,
  voiced: ONE,
  loud: Option.none(),
});

const talkAt = (line: Line, at: { readonly time: number; readonly start: number }): VowelInput => {
  const elapsed = (at.time / REHEARSE.millis - at.start) % line.length;
  return pipe(
    Hearing.hear(Option.some(line), elapsed).speech.voice,
    Option.flatten,
    Option.match({
      onNone: () => quietInput,
      onSome: (spoken) => sayInput(spoken.vowel, spoken.volume),
    }),
  );
};

/** @hime5 utsushimi.rehearse.lip-round */
export interface LipRound {
  readonly input: VowelInput;
  readonly over: boolean;
}

const lipAt = (at: { readonly time: number; readonly start: number }): LipRound => {
  const beat = (at.time / REHEARSE.millis - at.start) / REHEARSE.beat;
  const round = Math.floor(beat);
  if (round >= REHEARSE.rounds) {
    return { input: quietInput, over: true };
  }
  const vowel = VOWELS[round % VOWELS.length] ?? "a";
  const open =
    Math.sin(Math.PI * Num.clamp((beat - round) / REHEARSE.open, ZERO, ONE)) ** REHEARSE.power;
  return { input: sayInput(vowel, open), over: false };
};

const seconds = (time: number): number => time / REHEARSE.millis;

/** @hime5 utsushimi.drive-avatar.rehearse.rehearse-functions */
export const Rehearse = { talkAt, lipAt, seconds, lineOf: Talk.lineOf };
