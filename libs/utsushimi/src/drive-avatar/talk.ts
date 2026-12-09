import { Array as Arr, Option, Record as Rec, String as Str, pipe } from "effect";

import { ONE, ZERO } from "#/consts.ts";
import type { Vowel } from "#/vowels.ts";
import { VOWEL } from "#/vowels.ts";

import KANA from "./kana.json" with { type: "json" };

/** @hime5 utsushimi.talk.vowel-kana */
const VOWEL_KANA: Readonly<Record<Vowel, string>> = KANA.vowels;

/** @hime5 utsushimi.talk.pauses */
const PAUSES: Readonly<Record<string, number>> = KANA.pauses;

/** @hime5 utsushimi.talk.beat */
const BEAT = {
  base: 0.125,
  spread: 0.035,
  volume: 0.62,
  volumeSpread: 0.38,
  long: 0.2,
  longVolume: 0.7,
  hum: 0.12,
  humVolume: 0.12,
  tail: 0.4,
  hashX: 12.9898,
  hashY: 78.233,
  hashScale: 43_758.5453,
  durationSeed: 1,
  volumeSeed: 2,
};

/** @hime5 utsushimi.talk.phrase-breaks */
const PHRASE_BREAKS = new Set(KANA.breaks);

/** @hime5 utsushimi.talk.longs */
const LONGS = new Set(KANA.longs);

/** @hime5 utsushimi.drive-avatar.talk.beat */
export interface Beat {
  readonly start: number;
  readonly end: number;
  readonly vowel: Vowel;
  readonly volume: number;
  readonly closing: boolean;
  readonly long: boolean;
}

/** @hime5 utsushimi.talk.line */
export interface Line {
  readonly beats: readonly Beat[];
  readonly length: number;
  readonly end: number;
  readonly phrases: readonly number[];
}

const hash = (count: number, seed: number): number => {
  const value = Math.sin(count * BEAT.hashX + seed * BEAT.hashY) * BEAT.hashScale;
  return value - Math.floor(value);
};

const vowelOf = (char: string): Option.Option<Vowel> =>
  pipe(
    Rec.toEntries(VOWEL_KANA),
    Arr.findLast(([, kana]) => Str.includes(char)(kana)),
    Option.map(([vowel]) => vowel),
  );

/** @hime5 utsushimi.talk.cursor */
interface Cursor {
  time: number;
  previous: Vowel;
  count: number;
}

class LineBuilder {
  readonly #beats: Beat[] = [];
  readonly #phrases: number[] = [];
  readonly #cursor: Cursor = { time: ZERO, previous: VOWEL.ah, count: ZERO };

  public constructor() {
    this.#phrases.push(this.#cursor.time);
  }

  public readonly add = (char: string): void => {
    this.#cursor.count += ONE;
    pipe(
      vowelOf(char),
      Option.match({
        onSome: (vowel) => {
          this.#spoken(char, vowel);
        },
        onNone: () => {
          this.#unvoiced(char);
        },
      }),
    );
  };

  readonly #unvoiced = (char: string): void => {
    if (LONGS.has(char)) {
      this.#held(BEAT.long, { vowel: this.#cursor.previous, volume: BEAT.longVolume });
      return;
    }
    if (char === KANA.hum) {
      this.#held(BEAT.hum, { vowel: VOWEL.oo, volume: BEAT.humVolume });
      return;
    }
    this.#pause(char);
  };

  public readonly line = (): Line => {
    const end = pipe(
      Arr.last(this.#beats),
      Option.match({ onNone: () => this.#cursor.time, onSome: (beat) => beat.end }),
    );
    return {
      beats: this.#beats,
      length: this.#cursor.time + BEAT.tail,
      end,
      phrases: this.#phrases,
    };
  };

  readonly #spoken = (char: string, vowel: Vowel): void => {
    const { count, time } = this.#cursor;
    const duration = BEAT.base + BEAT.spread * hash(count, BEAT.durationSeed);
    this.#beats.push({
      start: time,
      end: time + duration,
      vowel,
      volume: BEAT.volume + BEAT.volumeSpread * hash(count, BEAT.volumeSeed),
      closing: Str.includes(char)(KANA.closing),
      long: false,
    });
    this.#cursor.time = time + duration;
    this.#cursor.previous = vowel;
  };

  readonly #held = (
    duration: number,
    sound: { readonly vowel: Vowel; readonly volume: number },
  ): void => {
    const { time } = this.#cursor;
    this.#beats.push({ start: time, end: time + duration, ...sound, closing: false, long: true });
    this.#cursor.time = time + duration;
  };

  readonly #pause = (char: string): void => {
    this.#cursor.time += Option.getOrElse(Rec.get(PAUSES, char), () => ZERO);
    if (PHRASE_BREAKS.has(char)) {
      this.#phrases.push(this.#cursor.time);
    }
  };
}

const lineOf = (text: string): Line => {
  const builder = new LineBuilder();
  for (const char of text) {
    builder.add(char);
  }
  return builder.line();
};

const beatAt = (line: Line, time: number): Option.Option<Beat> =>
  pipe(
    line.beats,
    Arr.findFirst((beat) => time >= beat.start && time < beat.end),
  );

/** @hime5 utsushimi.talk.talk */
export const Talk = { lineOf, beatAt };
