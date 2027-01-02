import { Array as Arr, Option, Record as Rec, String as Str, pipe } from "effect";
import { describe, expect, it } from "vite-plus/test";

import { hostilePackagesOf } from "./hostile-packages.ts";

/** @hime5 monkey-test.hostile-packages.test.seed */
const SEED = 1;

/** @hime5 monkey-test.hostile-packages.test.other-seed */
const OTHER_SEED = 2;

/** @hime5 monkey-test.hostile-packages.test.no-skills */
const NO_SKILLS = 0;

/** @hime5 monkey-test.hostile-packages.test.long-run-length */
const LONG_RUN_LENGTH = 150;

/** @hime5 monkey-test.hostile-packages.test.long-run */
const LONG_RUN = Str.repeat(LONG_RUN_LENGTH)("a");

/** @hime5 monkey-test.hostile-packages.test.script-scheme */
const SCRIPT_SCHEME = Arr.join(["java", "script:"], "");

describe("hostilePackagesOf", () => {
  it("replays the same packages from the same seed and changes them with another", () => {
    expect(hostilePackagesOf(SEED)).toStrictEqual(hostilePackagesOf(SEED));
    expect(hostilePackagesOf(SEED)).not.toStrictEqual(hostilePackagesOf(OTHER_SEED));
  });

  it("gives every package a manifest and a skill with frontmatter", () => {
    for (const { files } of hostilePackagesOf(SEED)) {
      expect(Rec.has(files, "package.json")).toBe(true);

      const skills = pipe(
        Rec.keys(files),
        Arr.filter((file) => Str.endsWith("/SKILL.md")(file)),
      );

      expect(skills.length).toBeGreaterThan(NO_SKILLS);

      for (const file of skills) {
        expect(Str.startsWith("---\ndescription: ")(files[file] ?? "")).toBe(true);
      }
    }
  });

  it("carries the traps that broke a page before", () => {
    const text = pipe(
      Arr.head(hostilePackagesOf(SEED)),
      Option.map(({ files }) => Arr.join(Rec.values(files), "\n")),
      Option.getOrElse(() => ""),
    );

    expect(text).toContain("| col0-");
    expect(text).toContain(SCRIPT_SCHEME);
    expect(text).toContain("###### h6");
    expect(text).toContain(LONG_RUN);
  });
});
