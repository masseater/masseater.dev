import { describe, expect, it } from "vite-plus/test";

import type { Block } from "#/project/index.ts";

import { midiDesign, midiKey } from "./midi-design.ts";

/** @hime5 nembrook.midi-design.test.first */
const FIRST: Block = {
  id: "a",
  layer: 0,
  song: "first",
  srcBar: 8,
  bars: 4,
  at: 0,
  shift: 0,
};

/** @hime5 nembrook.midi-design.test.second */
const SECOND: Block = {
  id: "b",
  layer: 0,
  song: "raised",
  srcBar: 8,
  bars: 4,
  at: 4,
  shift: -3,
};

/** @hime5 nembrook.midi-design.test.bpm */
const BPM = 150;

/** @hime5 nembrook.midi-design.test.end */
const END = 8;

describe("the design that is arranged as MIDI", () => {
  it("ends where the base row ends and drops everything the arranger does not read", () => {
    const made = midiDesign({ blocks: [FIRST, SECOND], bpm: BPM });

    expect(made).toStrictEqual({
      bpm: BPM,
      bars: END,
      blocks: [
        { layer: 0, song: "first", srcBar: 8, bars: 4, at: 0, shift: 0 },
        { layer: 0, song: "raised", srcBar: 8, bars: 4, at: 4, shift: -3 },
      ],
    });
  });

  it("does not stretch the arrangement for a guest that runs past the end", () => {
    const guest = { ...SECOND, id: "g", layer: 1, at: 6, bars: 4 };

    expect(midiDesign({ blocks: [FIRST, SECOND, guest], bpm: BPM }).bars).toBe(END);
  });

  it("tells apart two designs that differ in one block", () => {
    const first = midiDesign({ blocks: [FIRST, SECOND], bpm: BPM });
    const moved = midiDesign({ blocks: [FIRST, { ...SECOND, shift: 0 }], bpm: BPM });

    expect(midiKey(first)).not.toBe(midiKey(moved));
    expect(midiKey(first)).toBe(midiKey(midiDesign({ blocks: [FIRST, SECOND], bpm: BPM })));
  });
});
