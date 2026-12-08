import { describe, expect, it } from "vite-plus/test";

import type { Block } from "#/project/index.ts";
import { tune } from "#/song/index.test.support.ts";
import { prepare } from "#/song/index.ts";

import { dropped, hasMoved, hottestBar, shownBars, stepped, stepsOf } from "./grid.ts";

/** @hime5 nembrook.grid.test.song */
const song = prepare(tune({ key: "first", root: 0 }));

/** @hime5 nembrook.grid.test.layers */
const LAYERS = 3;

/** @hime5 nembrook.grid.test.block */
const BLOCK: Block = { id: "b", layer: 1, song: "first", srcBar: 30, bars: 2, at: 4, shift: 11 };

/** @hime5 nembrook.grid.test.edit */
const EDIT = { block: BLOCK, song, layers: LAYERS } as const;

/** @hime5 nembrook.grid.test.hot */
const HOT = [
  { bar: 2, bars: 4, heat: 0.4 },
  { bar: 9, bars: 4, heat: 0.9 },
];

/** @hime5 nembrook.grid.test.drag */
const DRAG = { near: { dx: 3, dy: 3 }, far: { dx: 50, dy: -40 } } as const;

/** @hime5 nembrook.grid.test.expected */
const EXPECTED = {
  lastBars: 2,
  limit: 12,
  shown: 40,
  long: 108,
  hottest: 9,
  none: 0,
  shortest: 1,
  lastLayer: 2,
  far: 100,
} as const;

describe("the timeline grid", () => {
  it("keeps a block inside its song when the source or the length is stepped", () => {
    expect(stepped({ ...EDIT, field: "src", delta: 1 }).srcBar).toBe(BLOCK.srcBar);
    expect(stepped({ ...EDIT, field: "len", delta: 1 }).bars).toBe(EXPECTED.lastBars);
    expect(stepped({ ...EDIT, field: "len", delta: -5 }).bars).toBe(EXPECTED.shortest);
  });

  it("stops the shift at an octave and the layer at the last lane", () => {
    expect(stepped({ ...EDIT, field: "shift", delta: 5 }).shift).toBe(EXPECTED.limit);
    expect(stepped({ ...EDIT, field: "layer", delta: 5 }).layer).toBe(EXPECTED.lastLayer);
    expect(stepped({ ...EDIT, field: "at", delta: -9 }).at).toBe(EXPECTED.none);
  });

  it("turns a drag into whole bars and lanes once it has left the press point", () => {
    expect(hasMoved(DRAG.near)).toBe(false);
    expect(hasMoved(DRAG.far)).toBe(true);
    expect(stepsOf(DRAG.far)).toStrictEqual({ bars: 2, lanes: -1 });
    expect(dropped({ block: BLOCK, layers: LAYERS, bars: 2, lanes: -1 })).toMatchObject({
      at: 6,
      layer: 0,
    });
  });

  it("starts a new block at the hottest part, or at the top without one", () => {
    expect(hottestBar(HOT)).toBe(EXPECTED.hottest);
    expect(hottestBar([])).toBe(EXPECTED.none);
  });

  it("always leaves room after the last block", () => {
    expect(shownBars(EXPECTED.none)).toBe(EXPECTED.shown);
    expect(shownBars(EXPECTED.far)).toBe(EXPECTED.long);
  });
});
