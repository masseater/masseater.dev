import { Array as Arr, Option, pipe } from "effect";
import { describe, expect, it } from "vite-plus/test";

import type { Block, Request } from "./docs.ts";
import {
  barsToSeconds,
  baseRow,
  layerCount,
  openRequest,
  placedBars,
  seamsOf,
  totalBars,
  waitingRequests,
} from "./timeline.ts";

const block = (id: string, patch: Partial<Block>): Block => ({
  id,
  layer: 0,
  song: "first",
  srcBar: 0,
  bars: 4,
  at: 0,
  shift: 0,
  ...patch,
});

/** @hime5 nembrook.timeline.test.blocks */
const BLOCKS = [
  block("b", { at: 4 }),
  block("a", {}),
  block("c", { at: 12, bars: 2 }),
  block("v", { layer: 2, at: 4, from: "s:x" }),
  block("w", { layer: 1, at: 8, from: "s:x" }),
];

/** @hime5 nembrook.timeline.test.requests */
const REQUESTS: readonly Request[] = [
  { id: "r1", kind: "idea", text: "", state: "open", ref: "i1" },
  { id: "r2", kind: "idea", text: "", state: "done", ref: "i2" },
  { id: "r3", kind: "release", text: "", state: "open" },
];

/** @hime5 nembrook.timeline.test.expected */
const EXPECTED = {
  bars: 14,
  empty: 0,
  layers: 3,
  declared: 5,
  least: 1,
  seconds: 8,
  seamAt: 4,
} as const;

/** @hime5 nembrook.timeline.test.tempo */
const TEMPO = { bars: 4, bpm: 120 } as const;

const idsOf = (items: readonly Readonly<{ id: string }>[]): readonly string[] =>
  pipe(
    items,
    Arr.map((item) => item.id),
  );

describe("timeline", () => {
  it("measures the bars up to the last block", () => {
    expect(totalBars(BLOCKS)).toBe(EXPECTED.bars);
    expect(totalBars([])).toBe(EXPECTED.empty);
  });

  it("turns bars into seconds at the medley tempo", () => {
    expect(barsToSeconds(TEMPO)).toBe(EXPECTED.seconds);
  });

  it("counts the layers the blocks use or the project declares", () => {
    expect(layerCount({ project: {}, blocks: BLOCKS })).toBe(EXPECTED.layers);
    expect(layerCount({ project: { layers: EXPECTED.declared }, blocks: BLOCKS })).toBe(
      EXPECTED.declared,
    );
    expect(layerCount({ project: {}, blocks: [] })).toBe(EXPECTED.least);
  });

  it("orders the first layer by position", () => {
    expect(idsOf(baseRow(BLOCKS))).toStrictEqual(["a", "b", "c"]);
  });

  it("finds a seam only where two blocks of the first layer touch", () => {
    const seams = seamsOf(BLOCKS);

    expect(idsOf(seams)).toStrictEqual(["a_b"]);
    expect(seams[EXPECTED.empty]).toMatchObject({ at: EXPECTED.seamAt });
  });

  it("names the bars a candidate was placed on", () => {
    expect(placedBars({ blocks: BLOCKS, from: "s:x" })).toStrictEqual(Option.some("5–12"));
    expect(placedBars({ blocks: BLOCKS, from: "s:y" })).toStrictEqual(Option.none());
  });

  it("finds an open request by kind and reference", () => {
    const asked = (ref: string): Option.Option<Request> =>
      openRequest({ requests: REQUESTS, kind: "idea", ref: Option.some(ref) });

    expect(Option.map(asked("i1"), (item) => item.id)).toStrictEqual(Option.some("r1"));
    expect(asked("i2")).toStrictEqual(Option.none());

    const release = openRequest({ requests: REQUESTS, kind: "release", ref: Option.none() });

    expect(Option.isSome(release)).toBe(true);
    expect(idsOf(waitingRequests({ requests: REQUESTS, kind: "idea" }))).toStrictEqual(["r1"]);
  });
});
