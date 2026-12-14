import { page, verbatim } from "@masseater.dev/plover";
import type { PageMap } from "@masseater.dev/plover";
import { Option } from "effect";

import { CollectionPage } from "#/collection/index.ts";
import type { AppRoute } from "#/config/index.ts";
import { EntryPage } from "#/entry-page/index.ts";
import { categoryMeta, categoryOf, entryOf } from "#/entry/index.ts";

import { notFoundHead } from "./site-options.ts";

/**
 * @hime5 portfolio.entry-pages.entry-pages
 * @stability experimental
 */
export const entryPages: Pick<PageMap<typeof AppRoute>, "Collection" | "Entry"> = {
  Collection: page(CollectionPage, {
    props: ({ params, search }) => ({
      category: Option.getOrThrow(categoryOf(params.category)),
      tag: search.tag,
    }),
    key: ({ params }) => params.category,
    found: ({ params }) => Option.isSome(categoryOf(params.category)),
    head: ({ params }) =>
      Option.match(categoryOf(params.category), {
        onNone: notFoundHead,
        onSome: (category) => ({
          title: verbatim(categoryMeta[category].title),
          description: verbatim(categoryMeta[category].description),
        }),
      }),
    prefetch: false,
  }),
  Entry: page(EntryPage, {
    props: ({ params }) => {
      const { category, slug } = Option.getOrThrow(entryOf(params));
      return { category, slug };
    },
    key: ({ params }) => `${params.category}/${params.slug}`,
    found: ({ params }) => Option.isSome(entryOf(params)),
    head: ({ params }) =>
      Option.match(entryOf(params), {
        onNone: notFoundHead,
        onSome: ({ title, description }) => ({
          title: verbatim(title),
          description: verbatim(description),
        }),
      }),
    prefetch: false,
  }),
};
