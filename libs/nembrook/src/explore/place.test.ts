import { describe, expect, it } from "vite-plus/test";

import type { Project, Work, Block } from "#/project/index.ts";

import { Pick } from "./messages.ts";
import { placedWrites } from "./place.ts";

/** @hime5 nembrook.place.test.project */
const project: Project = { id: "p", name: "medley", bpm: 120, layers: 2 };

/** @hime5 nembrook.place.test.first */
const FIRST: Block = {
  id: "a",
  layer: 0,
  song: "first",
  srcBar: 8,
  bars: 4,
  at: 0,
  shift: 0,
};

/** @hime5 nembrook.place.test.second */
const SECOND: Block = {
  id: "b",
  layer: 0,
  song: "raised",
  srcBar: 8,
  bars: 4,
  at: 4,
  shift: -3,
};

/** @hime5 nembrook.place.test.work */
const work: Work = {
  blocks: [FIRST, SECOND],
  joins: [],
  ideas: [],
  releases: [],
  requests: [],
};

const { blocks } = work;

/** @hime5 nembrook.place.test.blocks */
const BLOCKS = "projects/p/blocks";

/** @hime5 nembrook.place.test.stack */
const STACK = Pick.Stack({
  play: "s",
  songs: [
    { key: "raised", bar: 8, shift: -2 },
    { key: "first", bar: 12, shift: 1 },
  ],
  bars: 8,
  chords: "first",
});

/** @hime5 nembrook.place.test.join */
const JOIN = Pick.Join({
  play: "j",
  from: { key: "first", bar: 16 },
  to: { key: "raised", bar: 8 },
  shift: -3,
});

describe("a candidate placed on the timeline", () => {
  it("puts the song that gives the chords on the first layer after the last block", () => {
    expect(placedWrites({ pick: STACK, project, blocks })).toMatchObject([
      { _tag: "Add", path: BLOCKS, data: { layer: 0, song: "first", srcBar: 12, at: 8, bars: 8 } },
      { _tag: "Add", path: BLOCKS, data: { layer: 1, song: "raised", srcBar: 8, at: 8, bars: 8 } },
    ]);
  });

  it("adds a layer to a project that has too few for the stack", () => {
    const narrow = { ...project, layers: 1 };

    expect(placedWrites({ pick: STACK, project: narrow, blocks })).toMatchObject([
      { _tag: "Add" },
      { _tag: "Add" },
      { _tag: "Update", path: "projects", id: "p", data: { layers: 2 } },
    ]);
  });

  it("puts the four bars before a join and the four bars after it in a row", () => {
    expect(placedWrites({ pick: JOIN, project, blocks })).toMatchObject([
      { data: { layer: 0, song: "first", srcBar: 12, bars: 4, at: 8, shift: 0 } },
      { data: { layer: 0, song: "raised", srcBar: 8, bars: 4, at: 12, shift: -3 } },
    ]);
  });
});
