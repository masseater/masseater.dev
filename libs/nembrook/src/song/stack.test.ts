import { describe, expect, it } from "vite-plus/test";

import { prepare } from "./song.ts";
import { bestStack, chordAgreement, clashOf, consonance, splitShift, stackFit } from "./stack.ts";
import { tune } from "./tune.test.support.ts";

const ROOT = { first: 0, raised: 3, sharp: 1 } as const;
const SHIFT = { none: 0, back: -3, up: 4 } as const;
const SPAN = { beat: 0, beats: 16 } as const;
const FULL = 1;
const NONE = 0;
const SPLIT = { back: { host: 2, guest: -1 }, up: { host: -2, guest: 2 } } as const;

const first = prepare(tune({ key: "first", root: ROOT.first }));
const raised = prepare(tune({ key: "raised", root: ROOT.raised }));
const sharp = prepare(tune({ key: "sharp", root: ROOT.sharp }));

const over = (guest: typeof first) =>
  ({ host: first, hostBeat: SPAN.beat, guest, guestBeat: SPAN.beat, beats: SPAN.beats }) as const;

describe("a stack of two songs", () => {
  it("fits a song on itself without clashes", () => {
    const fit = stackFit({ ...over(first), shift: SHIFT.none });

    expect(clashOf(fit)).toBe(NONE);
    expect(consonance(fit)).toBe(FULL);
    expect(chordAgreement(fit)).toBe(FULL);
  });

  it("finds the shift that brings a transposed song back", () => {
    const best = bestStack(over(raised));

    expect(best.shift).toBe(SHIFT.back);
    expect(clashOf(best.fit)).toBe(NONE);
    expect(chordAgreement(best.fit)).toBe(FULL);
  });

  it("counts the phrases that sit a semitone apart", () => {
    const fit = stackFit({ ...over(sharp), shift: SHIFT.none });

    expect(fit.melodyClash).toBeGreaterThan(NONE);
    expect(consonance(fit)).toBe(NONE);
  });

  it("splits a shift between the host and the guest", () => {
    expect(splitShift(SHIFT.back)).toStrictEqual([SPLIT.back.host, SPLIT.back.guest]);
    expect(splitShift(SHIFT.up)).toStrictEqual([SPLIT.up.host, SPLIT.up.guest]);
  });
});
