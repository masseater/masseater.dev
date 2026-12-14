import { describe, expect, it } from "vite-plus/test";

import type { Block } from "#/project/index.ts";
import { libraryOf } from "#/song/index.ts";

import { joinClips, renderedClips, stackClips, timelineClips } from "./clips.ts";

/** @hime5 nembrook.clips.test.first */
const FIRST: Block = {
  id: "a",
  layer: 0,
  song: "first",
  srcBar: 8,
  bars: 4,
  at: 0,
  shift: 0,
};

/** @hime5 nembrook.clips.test.second */
const SECOND: Block = {
  id: "b",
  layer: 0,
  song: "raised",
  srcBar: 8,
  bars: 4,
  at: 4,
  shift: -3,
};

/** @hime5 nembrook.clips.test.tunes */
const tunes = [tune({ key: "first", root: 0 }), tune({ key: "raised", root: 3 })];

/** @hime5 nembrook.clips.test.library */
const library = libraryOf({ songs: tunes, hot: {} });

const find = library.lookup;

/** @hime5 nembrook.clips.test.bpm */
const BPM = 120;

describe("the clips that a preview plays", () => {
  it("cuts the timeline to the bars that are played", () => {
    const clips = timelineClips({ find, blocks: [FIRST, SECOND], bpm: BPM, from: 2, to: 6 });

    expect(clips).toMatchObject([
      { url: "audio/first.mp3", sec: 20, seconds: 4, at: 0, shift: 0, tempo: 1 },
      { url: "audio/raised.mp3", sec: 16, seconds: 4, at: 4, shift: -3, tempo: 1 },
    ]);
  });

  it("plays only the voice of a block on an upper layer and speeds it to the project", () => {
    const upper = { ...SECOND, layer: 1 };
    const clips = timelineClips({ find, blocks: [upper], bpm: 180, from: 0, to: 8 });

    expect(clips).toMatchObject([{ url: "audio/raised-v.mp3", tempo: 1.5, gain: 1 }]);
  });

  it("stacks voices over the mix of the song that gives the chords", () => {
    const songs = [
      { key: "first", bar: 8, shift: 1 },
      { key: "raised", bar: 8, shift: -2 },
    ];
    const clips = stackClips({ find, bpm: BPM, songs, bars: 16, chords: "first" });

    expect(clips).toMatchObject([
      { url: "audio/first.mp3", seconds: 16, shift: 1 },
      { url: "audio/raised-v.mp3", seconds: 16, shift: -2 },
    ]);
  });

  it("plays four bars before a join and four bars after it", () => {
    const edges = { from: { key: "first", bar: 16 }, to: { key: "raised", bar: 8 } };
    const clips = joinClips({ find, bpm: BPM, ...edges, shift: -3 });

    expect(clips).toMatchObject([
      { url: "audio/first.mp3", sec: 24, at: 0, shift: 0 },
      { url: "audio/raised.mp3", sec: 16, at: 8, shift: -3 },
    ]);
  });

  it("plays what was rendered under a key from a second", () => {
    expect(renderedClips({ key: "design", from: 8 })).toStrictEqual([
      { _tag: "Rendered", key: "design", from: 8 },
    ]);
  });
});
