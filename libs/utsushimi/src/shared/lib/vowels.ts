import { Array as Arr, Record as Rec, pipe } from "effect";

export const VOWELS = ["a", "i", "u", "e", "o"] as const;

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
