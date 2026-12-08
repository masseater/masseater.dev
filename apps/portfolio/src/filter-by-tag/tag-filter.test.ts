import { Option } from "effect";
import { describe, expect, test } from "vite-plus/test";

import { tagCounts, withTag } from "./tag-filter.ts";

const entry = (
  slug: string,
  tags: readonly string[],
): Readonly<{ slug: string; tags: readonly string[] }> => ({
  slug,
  tags,
});

/** @hime5 portfolio.tag-filter.test.both */
const both = entry("a", ["OSS", "CI"]);

/** @hime5 portfolio.tag-filter.test.entries */
const entries = [both, entry("b", ["OSS"]), entry("c", [])];

describe("tagCounts", () => {
  test("件数の多い順、同数なら名前順に並ぶ", () => {
    expect(tagCounts(entries)).toStrictEqual([
      { tag: "OSS", count: 2 },
      { tag: "CI", count: 1 },
    ]);
  });
});

describe("withTag", () => {
  test("タグを持つ記事だけを残す", () => {
    expect(withTag(Option.some("CI"))(entries)).toStrictEqual([both]);
  });

  test("タグがなければすべて残す", () => {
    expect(withTag(Option.none())(entries)).toBe(entries);
  });
});
