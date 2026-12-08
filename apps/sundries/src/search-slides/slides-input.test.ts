import { Schema, String as Str } from "effect";
import { describe, expect, it } from "vite-plus/test";

import { DeckInput } from "./slides-input.ts";

const readable = Schema.is(DeckInput);

/** @hime5 sundries.slides-input.test.leaves-room */
const LEAVES_ROOM = 56;

/** @hime5 sundries.slides-input.test.too-long */
const TOO_LONG = 57;

/** @hime5 sundries.slides-input.test.multibyte-fits */
const MULTIBYTE_FITS = 18;

/** @hime5 sundries.slides-input.test.multibyte-too-long */
const MULTIBYTE_TOO_LONG = 19;

const deckOf =
  (unit: string) =>
  (times: number): unknown => ({ deck: Str.repeat(times)(unit) });

const asciiDeck = deckOf("a");

const wideDeck = deckOf("あ");

describe("get_deck の入力", () => {
  it("slide の id に収まらない長さの deck を断る", () => {
    expect(readable({ deck: "gisou-ukeoi" })).toBe(true);
    expect(readable(asciiDeck(LEAVES_ROOM))).toBe(true);
    expect(readable(asciiDeck(TOO_LONG))).toBe(false);
  });

  it("文字数でなくバイト数で数える", () => {
    expect(readable(wideDeck(MULTIBYTE_FITS))).toBe(true);
    expect(readable(wideDeck(MULTIBYTE_TOO_LONG))).toBe(false);
  });
});
