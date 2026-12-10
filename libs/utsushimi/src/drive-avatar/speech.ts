import { Array as Arr, Option, pipe } from "effect";

import { Branch } from "#/branch.ts";
import { ONE, TWO, ZERO } from "#/consts.ts";
import { Num } from "#/num.ts";
import type { Vowel } from "#/vowels.ts";

import { Talk } from "./talk.ts";
import type { Beat, Line } from "./talk.ts";

/** @hime5 utsushimi.speech.speech */
const SPEECH = {
  accentSpan: 0.34,
  linger: 0.5,
  beatBase: 0.55,
  beatSwell: 0.45,
  closeFrom: 0.15,
  closeTo: 0.5,
};

/** @hime5 utsushimi.speech.spoken */
export interface Spoken {
  readonly vowel: Vowel;
  readonly volume: number;
}

/** @hime5 utsushimi.drive-avatar.speech.speech */
export interface Speech {
  readonly accents: readonly number[];
  readonly envelope: number;
  readonly voice: Option.Option<Option.Option<Spoken>>;
}

/** @hime5 utsushimi.speech.quiet */
export const QUIET: Speech = { accents: [], envelope: ZERO, voice: Option.none() };

const loudnessOf = (beat: Beat, ratio: number): number => {
  const swell = Branch.pick(
    beat.long,
    ONE,
    SPEECH.beatBase + SPEECH.beatSwell * Math.sin(Math.PI * ratio),
  );
  if (beat.closing) {
    return swell * Num.sstep(SPEECH.closeFrom, SPEECH.closeTo, ratio);
  }
  return swell;
};

const spokenAt = (beat: Beat, elapsed: number): Spoken => {
  const ratio = (elapsed - beat.start) / (beat.end - beat.start);
  return { vowel: beat.vowel, volume: beat.volume * loudnessOf(beat, ratio) };
};

const accentsOf = (line: Line, elapsed: number): readonly number[] =>
  pipe(
    line.phrases,
    Arr.map((start) => (elapsed - start) / SPEECH.accentSpan),
    Arr.filter((ratio) => ratio > ZERO && ratio < ONE),
    Arr.map((ratio) => Math.sin(Math.PI * ratio) ** TWO),
  );

/** @hime5 utsushimi.speech.heard */
export interface Heard {
  readonly speech: Speech;
  readonly done: boolean;
}

const heardOf = (line: Line, elapsed: number): Heard => {
  const accents = accentsOf(line, elapsed);
  return pipe(
    Talk.beatAt(line, elapsed),
    Option.match({
      onNone: () => ({
        speech: { accents, envelope: ZERO, voice: Option.some(Option.none<Spoken>()) },
        done: elapsed > line.end + SPEECH.linger,
      }),
      onSome: (beat) => {
        const spoken = spokenAt(beat, elapsed);
        return {
          speech: { accents, envelope: spoken.volume, voice: Option.some(Option.some(spoken)) },
          done: false,
        };
      },
    }),
  );
};

const hear = (line: Option.Option<Line>, elapsed: number): Heard =>
  pipe(
    line,
    Option.match({
      onNone: () => ({
        speech: { accents: [], envelope: ZERO, voice: Option.some(Option.none<Spoken>()) },
        done: false,
      }),
      onSome: (spoken) => heardOf(spoken, elapsed),
    }),
  );

/** @hime5 utsushimi.speech.hearing */
export const Hearing = { hear };
