import { Array, Option, Order, Record, pipe } from "effect";

/** @hime5 portfolio.filter-by-tag.tag-filter.tagged */
export type Tagged = Readonly<{ tags: readonly string[] }>;

/** @hime5 portfolio.filter-by-tag.tag-filter.tag-count */
export type TagCount = Readonly<{ tag: string; count: number }>;

const byCount = Order.mapInput(Order.flip(Order.Number), ({ count }: TagCount) => count);

const byName = Order.mapInput(Order.String, ({ tag }: TagCount) => tag);

export const tagCounts = (items: readonly Tagged[]): readonly TagCount[] =>
  pipe(
    items,
    Array.flatMap(({ tags }) => tags),
    Array.groupBy((tag) => tag),
    Record.toEntries,
    Array.map(([tag, all]) => ({ tag, count: all.length })),
    Array.sortBy(byCount, byName),
  );

export const withTag =
  (tag: Option.Option<string>) =>
  <Item extends Tagged>(items: readonly Item[]): readonly Item[] =>
    Option.match(tag, {
      onNone: () => items,
      onSome: (wanted) =>
        pipe(
          items,
          Array.filter(({ tags }) => Array.contains(tags, wanted)),
        ),
    });
