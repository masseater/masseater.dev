import { Array as Arr, Option, Record as Rec, pipe } from "effect";
import { describe, expect, it } from "vite-plus/test";

import { coverage } from "./coverage.ts";
import { DRUM_NOTES, DRUM_VOICE, VOICES } from "./voices.ts";

/** @hime5 nembrook.coverage.test.loudest */
const LOUDEST = 127;

describe("what a trimmed SoundFont has to keep", () => {
  it("covers the program of every voice and the drum kit", () => {
    const programs = pipe(
      coverage(),
      Arr.map((part) => part.program),
    );
    const expected = pipe(
      VOICES,
      Arr.map((voice) => voice.program),
      Arr.append(DRUM_VOICE.program),
    );

    expect(programs).toStrictEqual(expected);
  });

  it("keeps every velocity, because a sample can sit in a narrow velocity layer", () => {
    for (const part of coverage()) {
      expect(part.velocities).toHaveLength(LOUDEST);
    }
  });

  it("keeps each drum pitch once", () => {
    const pitches = pipe(
      coverage(),
      Arr.last,
      Option.map((part) => part.pitches),
      Option.getOrElse(() => []),
    );

    expect(pitches).toStrictEqual(Arr.dedupe(Rec.values(DRUM_NOTES)));
  });
});
