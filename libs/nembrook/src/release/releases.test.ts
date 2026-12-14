import { Option } from "effect";
import { describe, expect, it } from "vite-plus/test";

import type { Release, Project, Work, Block } from "#/project/index.ts";
import { libraryOf } from "#/song/index.ts";

import { inspected, newestFirst, requestText } from "./releases.ts";

/** @hime5 nembrook.releases.test.project */
const project: Project = { id: "p", name: "medley", bpm: 120, layers: 2 };

/** @hime5 nembrook.releases.test.first */
const FIRST: Block = {
  id: "a",
  layer: 0,
  song: "first",
  srcBar: 8,
  bars: 4,
  at: 0,
  shift: 0,
};

/** @hime5 nembrook.releases.test.second */
const SECOND: Block = {
  id: "b",
  layer: 0,
  song: "raised",
  srcBar: 8,
  bars: 4,
  at: 4,
  shift: -3,
};

/** @hime5 nembrook.releases.test.work */
const work: Work = {
  blocks: [FIRST, SECOND],
  joins: [],
  ideas: [],
  releases: [],
  requests: [],
};

/** @hime5 nembrook.releases.test.tunes */
const tunes = [tune({ key: "first", root: 0 }), tune({ key: "raised", root: 3 })];

/** @hime5 nembrook.releases.test.library */
const library = libraryOf({ songs: tunes, hot: {} });

/** @hime5 nembrook.releases.test.old */
const OLD: Release = { id: "v1", version: "v1", exported: "2026-11-01", audio: "releases/v1.mp3" };

/** @hime5 nembrook.releases.test.checked */
const CHECKED: Release = {
  id: "v2",
  version: "v2",
  exported: "2026-11-20",
  audio: "releases/v2.mp3",
  checks: [{ label: "LUFS", value: "-9.1" }],
};

/** @hime5 nembrook.releases.test.new */
const NEW: Release = { id: "v3", version: "v3", exported: "2026-11-28", audio: "releases/v3.mp3" };

/** @hime5 nembrook.releases.test.releases */
const releases = [OLD, NEW, CHECKED];

describe("the releases of a medley", () => {
  it("lists the newest export first", () => {
    expect(newestFirst(releases)).toStrictEqual([NEW, CHECKED, OLD]);
  });

  it("inspects the chosen release, or the first one that has checks", () => {
    expect(inspected({ releases, selected: "v1" })).toStrictEqual(Option.some(OLD));
    expect(inspected({ releases, selected: "" })).toStrictEqual(Option.some(CHECKED));
    expect(inspected({ releases: [OLD], selected: "" })).toStrictEqual(Option.none());
  });

  it("asks for the first layer in the order it plays", () => {
    expect(requestText({ project, blocks: work.blocks, library })).toBe(
      "「medley」のタイムラインを LUNA に組んで検査してほしい。120 BPM、8 小節。レイヤー 1: first 0:16 から 4 小節（移調 0、小節 1）、raised 0:16 から 4 小節（移調 −3、小節 5）",
    );
  });
});
