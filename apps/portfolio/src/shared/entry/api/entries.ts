import { Array as Arr, Effect, Order, Record as Rec, Schema, pipe } from "effect";
import type { Cause, Option } from "effect";

import { CategorySchema, categoryOfDirectory } from "#/shared/entry/model/category.ts";
import type { Category } from "#/shared/entry/model/category.ts";
import { contentLocation } from "#/shared/entry/model/content.ts";
import { Frontmatter } from "#/shared/entry/model/entry.ts";
import type { Entry } from "#/shared/entry/model/entry.ts";

const decodeFrontmatter = Schema.decodeUnknownEffect(Frontmatter);

const decodeLocation = Schema.decodeUnknownEffect(Schema.Tuple([Schema.String, Schema.String]));

const decodeCategory = Schema.decodeUnknownOption(CategorySchema);

const toStatus = ({
  published,
  stage,
}: Readonly<Pick<typeof Frontmatter.Type, "published" | "stage">>): Entry["status"] => {
  if (!published) {
    return "draft";
  }
  if (stage === "idea") {
    return "idea";
  }
  return "published";
};

const toEntry = (
  { category, slug }: Readonly<Pick<Entry, "category" | "slug">>,
  { title, description, date, updated, tags, published, stage, infobox }: typeof Frontmatter.Type,
): Entry => ({
  category,
  slug,
  title,
  description,
  date,
  updated,
  tags,
  infobox,
  status: toStatus({ published, stage }),
});

const ownEntry = (
  category: Category,
  slug: string,
  frontmatter: unknown,
): Effect.Effect<Entry, Schema.SchemaError> =>
  decodeFrontmatter(frontmatter).pipe(
    Effect.map((decoded) => toEntry({ category, slug }, decoded)),
  );

const decodeEntry = ([path, frontmatter]: readonly [string, unknown]): Effect.Effect<
  Entry,
  Schema.SchemaError | Cause.NoSuchElementError
> =>
  decodeLocation(contentLocation(path)).pipe(
    Effect.flatMap(([directory, slug]) =>
      Effect.fromOption(categoryOfDirectory(directory)).pipe(
        Effect.flatMap((category) => ownEntry(category, slug, frontmatter)),
      ),
    ),
  );

const frontmatters = (): Record<string, unknown> =>
  import.meta.glob<unknown>("/content/*/*.md", {
    eager: true,
    import: "frontmatter",
    query: "?meta",
  });

const isVisible = ({ status }: Readonly<Pick<Entry, "status">>): boolean =>
  import.meta.env.DEV || status !== "draft";

/** @hime5 portfolio.entries.all-entries @stability experimental */
export const allEntries: Effect.Effect<
  readonly Entry[],
  Schema.SchemaError | Cause.NoSuchElementError
> = Effect.suspend(() =>
  Effect.forEach(Rec.toEntries(frontmatters()), decodeEntry, { concurrency: 1 }),
).pipe(
  Effect.map((entries) =>
    pipe(
      entries,
      Arr.filter(isVisible),
      Arr.sortWith(({ date }) => date, Order.flip(Order.String)),
    ),
  ),
);

/** @hime5 portfolio.entries.entries @stability experimental */
export const entries: readonly Entry[] = pipe(allEntries, Effect.orDie, Effect.runSync);

/** @stability experimental */
export const categoryOf = (category: string): Option.Option<Category> => decodeCategory(category);

/** @stability experimental */
export const collectionOf = (category: Category): readonly Entry[] =>
  pipe(
    entries,
    Arr.filter((entry) => entry.category === category),
  );

/** @stability experimental */
export const entryOf = ({
  category,
  slug,
}: Readonly<{ category: string; slug: string }>): Option.Option<Entry> =>
  pipe(
    entries,
    Arr.findFirst((entry) => entry.category === category && entry.slug === slug),
  );
