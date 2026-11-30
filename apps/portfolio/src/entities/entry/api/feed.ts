import { Array as Arr, DateTime, pipe } from "effect";
import { Feed } from "feed";

import { categoryMeta } from "#/entities/entry/model/category.ts";
import type { Entry } from "#/entities/entry/model/entry.ts";
import { entryOgImagePath, entryPath } from "#/entities/entry/model/entry.ts";
import { site } from "#/shared/config/index.ts";

/** @stability experimental */
export const feedXml = (entries: readonly Entry[]): string => {
  const feed = new Feed({
    title: site.name,
    description: site.description,
    id: site.url,
    link: site.url,
    language: site.locale,
    image: new URL(site.ogImage.path, site.url).href,
    copyright: `© ${site.name}`,
    feedLinks: { rss: `${site.url}${site.feedPath}` },
    author: { name: site.name, link: site.url },
  });
  for (const entry of pipe(
    entries,
    Arr.filter(({ status }) => status === "published"),
  )) {
    const link = `${site.url}${entryPath(entry)}`;
    feed.addItem({
      title: entry.title,
      id: link,
      link,
      description: entry.description,
      date: DateTime.toDateUtc(DateTime.makeUnsafe(entry.date)),
      category: [{ name: categoryMeta[entry.category].title }],
      image: new URL(entryOgImagePath(entry), site.url).href,
    });
  }
  return feed.rss2();
};
