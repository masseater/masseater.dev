import { Array as Arr, pipe } from "effect";
import { describe, expect, it } from "vite-plus/test";

import { STEPS_PER_BAR, STEPS_PER_BEAT } from "#/song/index.ts";
import type { SongData } from "#/song/index.ts";

import { arrange } from "./arrange.ts";
import type { Design } from "./design.ts";
import { BARS, ROOTS, SONG_KEYS } from "./medley.test.fixture.ts";
import { TRACKS } from "./score.ts";

/** @hime5 nembrook.arrange.test.none */
const NONE = 0;

/** @hime5 nembrook.arrange.test.one */
const ONE = 1;

const design = (): Design => ({
  bpm: 170,
  bars: BARS,
  blocks: [
    { layer: 0, song: "first", srcBar: 0, bars: 4, at: 0, shift: 0 },
    { layer: 0, song: "second", srcBar: 8, bars: 4, at: 4, shift: -2 },
    { layer: 1, song: "third", srcBar: 16, bars: 4, at: 2, shift: 3 },
  ],
});

const songs = (): ReadonlyMap<string, SongData> =>
  new Map(
    pipe(
      SONG_KEYS,
      Arr.map((key) => [key, tune({ key, root: ROOTS[key] })] as const),
    ),
  );

/** @hime5 nembrook.arrange.test.two */
const TWO = 2;

/** @hime5 nembrook.arrange.test.end-cymbal */
const END_CYMBAL = 70;

describe("arranging a medley from whole songs", () => {
  const arranged = arrange(design(), songs());
  const { plan } = arranged;

  it("passes its own gate with no semitone clash", () => {
    expect(arranged.problems).toStrictEqual([]);
    expect(plan.gate.clashes).toBe(NONE);
  });

  it("puts the kick on beat 1 and the snare on beat 2 of every bar", () => {
    for (const bar of Arr.range(NONE, BARS - ONE)) {
      const here = pipe(
        plan.hits,
        Arr.filter((hit) => hit.bar === bar),
      );

      expect(here).toContainEqual(expect.objectContaining({ track: "Kick", step: NONE }));
      expect(here).toContainEqual(
        expect.objectContaining({ track: "Snare", step: STEPS_PER_BEAT }),
      );
    }
  });

  it("keeps every note on the 32nd grid with a length and a pitch", () => {
    for (const track of TRACKS) {
      for (const note of plan.notes[track]) {
        expect(note.start * TWO).toBe(Math.round(note.start * TWO));
        expect(note.len).toBeGreaterThan(NONE);
        expect(note.pitch).toBeGreaterThan(NONE);
      }
    }
  });

  it("writes the same plan twice", () => {
    expect(arrange(design(), songs()).plan).toStrictEqual(plan);
  });

  it("counts the final bar as one past the end", () => {
    expect(plan.endBar).toBe(BARS);
    expect(plan.bars).toBe(BARS + ONE);
    expect(plan.hits).toContainEqual({ track: "Cymbal", bar: BARS, step: NONE, vel: END_CYMBAL });
  });
});

describe("the counter line of a guest block", () => {
  const { plan } = arrange(design(), songs());

  it("starts no earlier than the guest block", () => {
    const starts = pipe(
      plan.notes.Counter,
      Arr.map((note) => note.start),
    );

    const early = pipe(
      starts,
      Arr.filter((start) => start < TWO * STEPS_PER_BEAT * STEPS_PER_BEAT),
    );

    expect(early).toStrictEqual([]);
    expect(plan.layers).toHaveLength(ONE);
  });
});

/** @hime5 nembrook.arrange.test.gap-bars */
const GAP_BARS = 2;

/** @hime5 nembrook.arrange.test.pickup-steps */
const PICKUP_STEPS = 8;

/** @hime5 nembrook.arrange.test.gap-at */
const GAP_AT = 4;

/** @hime5 nembrook.arrange.test.second-at */
const SECOND_AT = 6;

/** @hime5 nembrook.arrange.test.orphan-at */
const ORPHAN_AT = 20;

describe("a table with gaps in its base row", () => {
  const gapped = {
    ...design(),
    bars: SECOND_AT + GAP_AT,
    blocks: [
      { layer: 0, song: "first", srcBar: 0, bars: GAP_AT, at: 0, shift: 0 },
      { layer: 0, song: "second", srcBar: 8, bars: GAP_AT, at: SECOND_AT, shift: -TWO },
    ],
  };
  const arranged = arrange(gapped, songs());

  it("says where it is silent", () => {
    expect(arranged.problems).toContain("bars 5-6: no section, silent");
  });

  it("writes nothing into the gap but the closing hit and the pickup of the next part", () => {
    const first = (GAP_AT + ONE) * STEPS_PER_BAR;
    const last = (GAP_AT + GAP_BARS) * STEPS_PER_BAR - PICKUP_STEPS;
    const inside = pipe(
      TRACKS,
      Arr.flatMap((track) => arranged.plan.notes[track]),
      Arr.filter((note) => note.start >= first && note.start < last),
    );

    expect(inside).toStrictEqual([]);
  });

  it("starts the second part where the table puts it", () => {
    const starts = pipe(
      arranged.plan.songs,
      Arr.map((song) => song.start),
    );

    expect(starts).toStrictEqual([NONE, SECOND_AT]);
  });

  it("leaves out a guest that has no section underneath", () => {
    const orphaned = {
      ...design(),
      blocks: [
        ...design().blocks,
        { layer: 1, song: "third", srcBar: 16, bars: TWO, at: ORPHAN_AT, shift: NONE },
      ],
    };

    expect(arrange(orphaned, songs()).problems).toContain(
      "bar 21: third has no section underneath and is left out",
    );
  });
});
