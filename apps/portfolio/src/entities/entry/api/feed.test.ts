import { Array as Arr, Option, Record as Rec, String as Str, pipe } from "effect";
import { expect, test } from "vite-plus/test";

import type { Entry } from "#/entities/entry/model/entry.ts";
import { site } from "#/shared/config/index.ts";

import { feedXml } from "./feed.ts";

const base = {
  description: "説明",
  date: "2026-01-02",
  updated: "2026-01-02",
  tags: [],
  infobox: [],
};
const entries: readonly Entry[] = [
  { ...base, category: "blogs", slug: "published-blog", title: "公開", status: "published" },
  { ...base, category: "blogs", slug: "idea-blog", title: "アイデア", status: "idea" },
  { ...base, category: "blogs", slug: "draft-blog", title: "下書き", status: "draft" },
];

const ITEM_ID = /<guid[^>]*>(?<id>[^<]+)<\/guid>/gu;

const itemIds = (feed: string): readonly string[] =>
  pipe(
    Arr.fromIterable(Str.matchAll(ITEM_ID)(feed)),
    Arr.map(({ groups }) =>
      pipe(
        Option.fromNullishOr(groups),
        Option.flatMap((found) => Rec.get(found, "id")),
      ),
    ),
    Arr.getSomes,
  );

const feedText = (): string => feedXml(entries);

test("フィードの記事は、公開した blogs の記事だけである", () => {
  expect(itemIds(feedText())).toStrictEqual([`${site.url}/blogs/published-blog`]);
});

test.each(["idea-blog", "draft-blog", "/sloppedia/"])("%s はフィードのどこにも出ない", (hidden) => {
  expect(feedText()).not.toContain(hidden);
});
