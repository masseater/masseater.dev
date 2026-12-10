import { Array as Arr, Equal, Option, Record as Rec, String as Str, pipe } from "effect";

import { articles } from "./articles.ts";
import type { Article } from "./articles.ts";
import type { CatalogExample, CatalogItem } from "./catalog.ts";
import examples from "./generated/examples.json";
import slugTable from "./slugs.json";

/** @hime5 portfolio.technique.root */
export const ROOT = "/seikin-techniques";

/** @hime5 portfolio.technique.technique.wiki-image */
export type WikiImage = Readonly<{
  title: string;
  src: string;
  width: number;
  height: number;
  file: string;
  artist: string;
  license: string;
}>;

/** @hime5 portfolio.technique.technique.example */
export type Example =
  | Exclude<CatalogExample, Readonly<{ kind: "link" }>>
  | Readonly<{ kind: "link"; href: string; label: string; image: Option.Option<WikiImage> }>;

/** @hime5 portfolio.technique.technique.origin */
export type Origin = Readonly<{
  article: Article;
  group: string;
  name: string;
  summary: readonly string[];
}>;

/** @hime5 portfolio.technique.technique.technique */
export type Technique = Readonly<{
  slug: string;
  name: string;
  origins: Arr.NonEmptyReadonlyArray<Origin>;
  examples: readonly Example[];
}>;

/** @hime5 portfolio.technique.wiki-images */
const wikiImages: Readonly<Record<string, WikiImage>> = examples;

/** @hime5 portfolio.technique.slugs */
const slugs: Readonly<Record<string, string>> = slugTable;

/** @hime5 portfolio.technique.catalogs */
const catalogs = import.meta.glob<readonly CatalogItem[]>(
  ["/content/slogs/laborious-techniques.md", "/content/slogs/video-vj-techniques.md"],
  { query: "?technique-catalog", import: "default", eager: true },
);

const itemsOf = (article: Article): readonly CatalogItem[] =>
  pipe(
    Rec.get(catalogs, `/content/slogs/${article}.md`),
    Option.getOrElse(() => []),
  );

/** @hime5 portfolio.technique.technique.entry */
type Entry = Readonly<{ article: Article; item: CatalogItem; slug: string }>;

const enrich = (example: CatalogExample): Example => {
  if (example.kind === "link") {
    return { ...example, image: Rec.get(wikiImages, example.href) };
  }
  return example;
};

const sameExample = (left: Example, right: Example): boolean => Equal.equals(left, right);

const slugOf = (name: string): string =>
  pipe(
    Rec.get(slugs, name),
    Option.getOrElse(() => pipe(name, Str.toLowerCase)),
  );

/** @hime5 portfolio.technique.entries */
const entries: readonly Entry[] = pipe(
  articles,
  Arr.flatMap((article) =>
    pipe(
      itemsOf(article),
      Arr.map((item) => ({ article, item, slug: slugOf(item.name) })),
    ),
  ),
);

const techniqueFrom = (group: Arr.NonEmptyReadonlyArray<Entry>): Technique => {
  const [{ slug, item }] = group;
  return {
    slug,
    name: item.name,
    origins: pipe(
      group,
      Arr.map((entry): Origin => ({
        article: entry.article,
        group: entry.item.group,
        name: entry.item.name,
        summary: entry.item.summary,
      })),
    ),
    examples: pipe(
      group,
      Arr.flatMap((entry) => pipe(entry.item.examples, Arr.map(enrich))),
      Arr.dedupeWith(sameExample),
    ),
  };
};

/** @hime5 portfolio.technique.grouped */
const grouped = Arr.groupBy(entries, ({ slug }) => slug);

export const techniqueOf = (slug: string): Option.Option<Technique> =>
  pipe(Rec.get(grouped, slug), Option.map(techniqueFrom));

/** @hime5 portfolio.technique.technique-list */
export const techniqueList: readonly Technique[] = pipe(
  entries,
  Arr.map(({ slug }) => slug),
  Arr.dedupe,
  Arr.flatMap((slug) => Option.toArray(techniqueOf(slug))),
);

export const techniquePath = (slug: string): string => `${ROOT}/${slug}`;
