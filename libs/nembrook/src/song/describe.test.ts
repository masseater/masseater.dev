import { describe, expect, it } from "vite-plus/test";

import { tune } from "#/song/index.test.support.ts";

import { chordMoveName, firstSungBar, keyName, preparedOf, sourceUrl } from "./describe.ts";

/** @hime5 nembrook.describe.test.fifth-up */
const FIFTH_UP = 7;

/** @hime5 nembrook.describe.test.unknown-move */
const UNKNOWN_MOVE = 12;

/** @hime5 nembrook.describe.test.voice */
const VOICE = { silent: 0, breath: 0.1, sung: 0.5, loud: 0.9 } as const;

/** @hime5 nembrook.describe.test.quiet */
const QUIET = [VOICE.silent, VOICE.breath, VOICE.sung, VOICE.loud];

/** @hime5 nembrook.describe.test.sung-from */
const SUNG_FROM = 2;

/** @hime5 nembrook.describe.test.tonic */
const TONIC = { key: "first", root: 0 } as const;

describe("describing a song", () => {
  it("links a Niconico id to Niconico and any other id to YouTube", () => {
    expect(sourceUrl({ id: "sm9" })).toBe("https://www.nicovideo.jp/watch/sm9");
    expect(sourceUrl({ id: "abc" })).toBe("https://www.youtube.com/watch?v=abc");
  });

  it("names a key with its accidental and mode", () => {
    expect(keyName({ tonic: "Bb", mode: "minor" })).toBe("B♭ マイナー");
    expect(keyName({ tonic: "F#", mode: "major" })).toBe("F♯ メジャー");
    expect(keyName({ tonic: "C", mode: "chromatic" })).toBe("C");
  });

  it("names a chord move and leaves an unknown one empty", () => {
    expect(chordMoveName(FIFTH_UP)).toBe("5 度上");
    expect(chordMoveName(UNKNOWN_MOVE)).toBe("");
  });

  it("finds the first bar where the voice is present", () => {
    expect(firstSungBar({ vocal: QUIET })).toBe(SUNG_FROM);
  });

  it("prepares a song once", () => {
    const data = tune(TONIC);

    expect(preparedOf(data)).toBe(preparedOf(data));
  });
});
