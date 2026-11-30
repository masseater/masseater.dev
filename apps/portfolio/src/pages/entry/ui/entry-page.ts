import { Component } from "@effect/ui";
import { Html } from "@effect/ui/html";
import { Option, Schema } from "effect";

import { CategorySchema, LoadBody, categoryMeta, entryOf } from "#/entities/entry/index.ts";
import { StarButton } from "#/features/star-songs/index.ts";

import { ArticlePage } from "./article-page.ts";
import { FeedEntryPage } from "./feed-entry-page.ts";

const EntryPageNoDeps = Html.component({
  name: "EntryPage",
  props: Schema.Struct({ category: CategorySchema, slug: Schema.String }),
  model: Schema.Struct({}),
  message: Schema.Never,
  queries: {
    loaded: { query: LoadBody, args: ({ props }) => props },
  },
}).make({
  init: () => ({}),
  update: (step) => step.model,
  view: (html) =>
    Option.match(entryOf(html.props), {
      onNone: () => html.article,
      onSome: (entry) => {
        const star = StarButton(html, {
          key: `star-${entry.category}-${entry.slug}`,
          props: { category: entry.category, slug: entry.slug },
        });
        if (categoryMeta[entry.category].layout === "feed") {
          return FeedEntryPage({ html, entry, star });
        }
        return ArticlePage({ html, entry, star });
      },
    }),
});

/** @stability experimental */
export const EntryPage = EntryPageNoDeps.pipe(Component.provide(LoadBody.layer));
