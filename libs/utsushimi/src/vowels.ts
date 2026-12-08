import { Array as Arr, Record as Rec, pipe } from "effect";

/** @hime5 utsushimi.vowels.vowels-by-name */
export const VOWEL = {
  ah: "a",
  ee: "i",
  oo: "u",
  eh: "e",
  oh: "o",
} as const;

/** @hime5 utsushimi.vowels.vowels */
export const VOWELS = [VOWEL.ah, VOWEL.ee, VOWEL.oo, VOWEL.eh, VOWEL.oh] as const;

export type Vowel = (typeof VOWELS)[number];

export type VowelWeights = Readonly<Record<Vowel, number>>;

export const vowelRecord = <Value>(
  make: (vowel: Vowel, index: number) => Value,
): Record<Vowel, Value> =>
  pipe(
    VOWELS,
    Arr.map((vowel, index) => [vowel, make(vowel, index)] as const),
    Rec.fromEntries,
  );
