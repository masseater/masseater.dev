import { Array as Arr, String as Str, pipe } from "effect";
import { describe, expect, it } from "vite-plus/test";

import { design, songs } from "./arrange.test.support.ts";
import { arrange } from "./arrange.ts";
import { rollOf } from "./roll.ts";
import { TRACKS } from "./score.ts";

/** @hime5 nembrook.roll.test.one */
const ONE = 1;

describe("the piano roll of a plan", () => {
  const { plan } = arrange(design(), songs());
  const roll = rollOf(plan);

  it("has a row set for every track and for the drums", () => {
    expect(
      pipe(
        roll,
        Arr.map((part) => part.name),
      ),
    ).toStrictEqual([...TRACKS, "Drums"]);
  });

  it("draws one rectangle for each note and each drum hit", () => {
    const drawn = pipe(
      roll,
      Arr.map((part) => Str.split("M")(part.path).length - ONE),
    );
    const counts = pipe(
      TRACKS,
      Arr.map((track) => plan.notes[track].length),
    );

    expect(drawn).toStrictEqual([...counts, plan.hits.length]);
  });
});
