import { Array as Arr, Record as Rec, pipe } from "effect";

/** @hime5 utsushimi.vowels.vowels-by-name */
export const VOWEL = {
  a: "a",
  i: "i",
  u: "u",
  e: "e",
  o: "o",
} as const;

/** @hime5 utsushimi.vowels.vowels */
export const VOWELS = [VOWEL.a, VOWEL.i, VOWEL.u, VOWEL.e, VOWEL.o] as const;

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
