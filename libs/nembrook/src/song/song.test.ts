import { describe, expect, it } from "vite-plus/test";

import { REST, barNear, barSeconds, pitchClass, prepare } from "./song.ts";
import { tune } from "./tune.test.support.ts";

/** @hime5 nembrook.song.test.song */
const song = prepare(tune({ key: "first", root: 0 }));

/** @hime5 nembrook.song.test.step */
const STEP = { first: 0, second: 2, rested: 62 } as const;

/** @hime5 nembrook.song.test.pitch */
const PITCH = { root: 60, third: 64, below: -1, leading: 11 } as const;

/** @hime5 nembrook.song.test.tone */
const TONE = { root: 0, flatSecond: 1, second: 2, fourth: 5 } as const;

/** @hime5 nembrook.song.test.tones */
const TONES = 12;

/** @hime5 nembrook.song.test.bar */
const BAR = { third: 2, hot: 8, cool: 0 } as const;

/** @hime5 nembrook.song.test.seconds */
const SECONDS = { third: 4, nearThird: 4.4 } as const;

/** @hime5 nembrook.song.test.rank */
const RANK = { top: 1, bottom: 0 } as const;

describe("a prepared song", () => {
  it("holds one pitch per sixteenth step and rests between phrases", () => {
    expect(song.melody[STEP.first]).toBe(PITCH.root);
    expect(song.melody[STEP.second]).toBe(PITCH.third);
    expect(song.melody[STEP.rested]).toBe(REST);
  });

  it("marks the tones that sit a semitone from a chord tone", () => {
    expect(song.roots[STEP.first]).toBe(TONE.root);
    expect(song.clashes[TONE.flatSecond]).toBe(RANK.top);
    expect(song.clashes[TONE.second]).toBe(RANK.bottom);
    expect(song.clashes[TONE.fourth]).toBe(RANK.top);
    expect(song.tones[TONE.root]).toBe(RANK.top);
    expect(song.tones[TONES + TONE.root]).toBe(RANK.top);
  });

  it("ranks each bar by its audience heat", () => {
    expect(song.rank[BAR.hot]).toBeGreaterThan(RANK.bottom);
    expect(song.rank[BAR.cool]).toBe(RANK.bottom);
  });

  it("finds the time of a bar and the bar nearest a time", () => {
    expect(barSeconds({ song, bar: BAR.third })).toBe(SECONDS.third);
    expect(barNear({ song, seconds: SECONDS.nearThird })).toBe(BAR.third);
  });

  it("wraps pitches below zero into one octave", () => {
    expect(pitchClass(PITCH.below)).toBe(PITCH.leading);
    expect(pitchClass(PITCH.root)).toBe(TONE.root);
  });
});
