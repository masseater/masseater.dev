import { Option } from "effect";
import { describe, expect, it } from "vite-plus/test";

import { project, work } from "#/entities/project/index.test.support.ts";
import type { Release } from "#/entities/project/index.ts";
import { library } from "#/entities/song/index.test.support.ts";

import { inspected, newestFirst, requestText } from "./releases.ts";

const OLD: Release = { id: "v1", version: "v1", exported: "2026-11-01", audio: "releases/v1.mp3" };
const CHECKED: Release = {
  id: "v2",
  version: "v2",
  exported: "2026-11-20",
  audio: "releases/v2.mp3",
  checks: [{ label: "LUFS", value: "-9.1" }],
};
const NEW: Release = { id: "v3", version: "v3", exported: "2026-11-28", audio: "releases/v3.mp3" };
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
