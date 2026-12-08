import { Array as Arr, Option } from "effect";
import { describe, expect, it } from "vite-plus/test";

import { bestJoin, entering, joinFit, leaving } from "./join.ts";
import { prepare } from "./song.ts";
import { tune } from "./tune.test.support.ts";

const ROOT = { first: 0, raised: 3, dominant: 7, none: -1 } as const;
const BAR = 4;
const SHIFT = { none: 0, back: -3 } as const;
const FOURTH = 5;
const CADENCE = { fourth: 1, unknown: 0.4 } as const;
const FULL = 1;
const TONES = 12;

const first = prepare(tune({ key: "first", root: ROOT.first }));
const raised = prepare(tune({ key: "raised", root: ROOT.raised }));
const flat = Arr.makeBy(TONES, () => FULL);

describe("a join between two phrases", () => {
  it("rates a chord that moves up a fourth highest", () => {
    const fit = joinFit({
      out: { root: ROOT.dominant, profile: flat },
      into: { root: ROOT.first, profile: flat },
      shift: SHIFT.none,
    });

    expect(fit.chordMove).toStrictEqual(Option.some(FOURTH));
    expect(fit.cadence).toBe(CADENCE.fourth);
  });

  it("gives a middle rating when a side has no chord", () => {
    const fit = joinFit({
      out: { root: ROOT.none, profile: flat },
      into: { root: ROOT.first, profile: flat },
      shift: SHIFT.none,
    });

    expect(fit.chordMove).toStrictEqual(Option.none());
    expect(fit.cadence).toBe(CADENCE.unknown);
  });

  it("matches the keys of a song and its transposed copy", () => {
    const crossing = {
      out: leaving({ song: first, bar: BAR }),
      into: entering({ song: raised, bar: BAR }),
    };

    expect(joinFit({ ...crossing, shift: SHIFT.back }).keyFit).toBeGreaterThan(
      bestJoin({ out: crossing.out, into: entering({ song: first, bar: BAR }) }).keyFit - FULL,
    );
    expect(joinFit({ ...crossing, shift: SHIFT.back }).keyFit).toBe(
      joinFit({
        out: crossing.out,
        into: entering({ song: first, bar: BAR }),
        shift: SHIFT.none,
      }).keyFit,
    );
  });
});
