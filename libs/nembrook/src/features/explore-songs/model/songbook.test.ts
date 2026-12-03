import { describe, expect, it } from "@effect/vitest";
import { Array as Arr, Effect, Option, Record as Rec, Schema, pipe } from "effect";

import { tune } from "#/entities/song/index.test.support.ts";

import { SongbookSchema, explore } from "./songbook.ts";

const ROOT = { first: 0, raised: 3, fifth: 7 } as const;
const SHIFT = { raised: -3, fifth: 5 } as const;
const HOT = { bar: 8, bars: 8, heat: 0.9 } as const;
const FULL = 1;
const NONE = 0;
const TONES = 12;

const book = explore([
  tune({ key: "first", root: ROOT.first }),
  tune({ key: "raised", root: ROOT.raised }),
  tune({ key: "fifth", root: ROOT.fifth }),
]);

const topStack = pipe(book.stacks, Arr.head, Option.getOrThrow);

const topJoin = pipe(book.joins, Arr.head, Option.getOrThrow);

const shiftOf = (key: string): number =>
  pipe(
    topStack.songs,
    Arr.findFirst((placed) => placed.key === key),
    Option.getOrThrow,
  ).shift;

const wrapped = (shift: number): number => (shift + TONES) % TONES;

describe("the songbook of three transposed copies of one tune", () => {
  it("stacks all three without clashes by shifting them to one key", () => {
    expect(topStack.songs).toHaveLength(Rec.keys(ROOT).length);
    expect(topStack.clash).toBe(NONE);
    expect(topStack.chordAgree).toBe(FULL);
    expect(wrapped(shiftOf("raised") - shiftOf("first"))).toBe(wrapped(SHIFT.raised));
    expect(wrapped(shiftOf("fifth") - shiftOf("first"))).toBe(wrapped(SHIFT.fifth));
  });

  it("joins the tunes in the key of the one that comes first", () => {
    expect(topJoin.from.key).toBe("first");
    expect(topJoin.to.key).toBe("raised");
    expect(topJoin.shift).toBe(SHIFT.raised);
    expect(topJoin.keyFit).toBe(FULL);
  });

  it("names the bars the audience reacts to", () => {
    expect(book.hot["first"]).toStrictEqual([HOT]);
  });

  it.effect("survives being written to a file and read back", () =>
    Effect.gen(function* roundTrip() {
      const file = Schema.fromJsonString(SongbookSchema);
      const written = yield* Schema.encodeEffect(file)(book);
      const read = yield* Schema.decodeEffect(file)(written);
      const rewritten = yield* Schema.encodeEffect(file)(read);

      expect(rewritten).toBe(written);
    }),
  );
});
