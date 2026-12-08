import { Array as Arr, Order, String as Str, pipe } from "effect";

import { newestFirst } from "./article.ts";
import type { Article } from "./article.ts";

export type WikiCategory<Item extends Article> = Readonly<{
  name: string;
  articles: readonly Item[];
}>;

const categoryOf =
  <Item extends Article>(articles: readonly Item[]) =>
  (name: string): WikiCategory<Item> => ({
    name,
    articles: pipe(
      articles,
      Arr.filter(({ tags }) => Arr.contains(tags, name)),
      Arr.sortWith(({ title }) => title, Order.String),
    ),
  });

export const categoriesOf = <Item extends Article>(
  articles: readonly Item[],
): readonly WikiCategory<Item>[] =>
  pipe(
    articles,
    Arr.flatMap(({ tags }) => tags),
    Arr.dedupe,
    Arr.map(categoryOf(articles)),
    Arr.sortWith(({ name }) => name, Order.String),
  );

/** @hime5 sloppedia.categories.box-count */
const BOX_COUNT = 8;

export const recentOf = <Item extends Article>(articles: readonly Item[]): readonly Item[] =>
  Arr.take(newestFirst(articles), BOX_COUNT);

export const randomOf = <Item extends Article>(articles: readonly Item[]): readonly Item[] =>
  Arr.take(
    Arr.sortWith(
      articles,
      ({ slug }) => {
        const shift = articles.length % slug.length;
        return Str.slice(shift, shift + slug.length)(slug + slug);
      },
      Order.String,
    ),
    BOX_COUNT,
  );
