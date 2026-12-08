import { page } from "@masseater.dev/plover";
import type { PageMap } from "@masseater.dev/plover";
import { Option } from "effect";

import { CollectionPage } from "#/features/collection/index.ts";
import { EntryPage } from "#/features/entry/index.ts";
import type { AppRoute } from "#/shared/config/index.ts";
import { categoryMeta, categoryOf, entryOf } from "#/shared/entry/index.ts";

import { NOT_FOUND_HEAD } from "./site-options.ts";

/** @hime5 portfolio.entry-pages.entry-pages @stability experimental */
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
        onNone: () => NOT_FOUND_HEAD,
        onSome: (category) => categoryMeta[category],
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
        onNone: () => NOT_FOUND_HEAD,
        onSome: ({ title, description }) => ({ title, description }),
      }),
    prefetch: false,
  }),
};
