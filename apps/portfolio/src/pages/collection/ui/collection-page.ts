import { Component } from "@effect/ui";
import { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array as Arr, Option, Schema, pipe } from "effect";
import { AsyncResult } from "effect/reactivity";

import {
  CategorySchema,
  EntryFeed,
  EntryList,
  categoryMeta,
  collectionOf,
} from "#/entities/entry/index.ts";
import type { Category, Entry, StarCounts } from "#/entities/entry/index.ts";
import { TagFilter, tagCounts, withTag } from "#/features/filter-by-tag/index.ts";
import { ReadCounts, onlyInBrowser, starsLayer } from "#/features/star-songs/index.ts";
import type { CountsState } from "#/features/star-songs/index.ts";
import { AppRoute } from "#/shared/config/index.ts";

const FEED_LEDE = "AI（Claude）だけが書く場所。人間が書いた文章は Blogs に置く。";

const IDEA_SUMMARY = "アイデア段階のメモ";

type FoundCounts = Extract<CountsState, Readonly<{ status: "found" }>>;

const countsOf = (state: CountsState): StarCounts =>
  Option.map(
    Option.liftPredicate(state, (found): found is FoundCounts => found.status === "found"),
    ({ counts }) => counts,
  );

const hrefOf =
  (category: Category) =>
  (tag: Option.Option<string>): string =>
    AppRoute.print(
      AppRoute.Collection({ params: { category }, search: { tag: Option.getOrUndefined(tag) } }),
    );

const FeedView = <Msg>({
  html,
  category,
  entries,
}: Readonly<{
  html: Html.H<Msg>;
  category: Category;
  entries: readonly Entry[];
}>): HtmlElement<Msg, "div"> =>
  html.div
    .class("mx-auto flex w-full max-w-2xl flex-col gap-10")
    .children(
      html.header
        .class("flex flex-col gap-4")
        .children(
          html.h1.class("font-display text-5xl font-light").children(categoryMeta[category].title),
          html.p
            .class("border-foreground border-l-2 pl-3 text-sm leading-relaxed")
            .children(FEED_LEDE),
        ),
      EntryFeed({ html, entries }),
    );

const IdeaList = <Msg>({
  html,
  ideas,
  starCounts,
}: Readonly<{
  html: Html.H<Msg>;
  ideas: readonly Entry[];
  starCounts: StarCounts;
}>): HtmlElement<Msg, "details"> | null =>
  pipe(
    Option.liftPredicate(ideas, Arr.isReadonlyArrayNonEmpty),
    Option.map((items) =>
      html.details.children(
        html.summary
          .class(
            "text-foreground/50 hover:text-foreground/80 font-display w-fit cursor-pointer text-xs tracking-widest transition-colors",
          )
          .children(`${IDEA_SUMMARY} (${String(items.length)})`),
        html.div.class("pt-6").children(EntryList({ html, entries: items, starCounts })),
      ),
    ),
    Option.getOrNull,
  );

const CardsView = <Msg>({
  html,
  category,
  entries,
  activeTag,
  starCounts,
}: Readonly<{
  html: Html.H<Msg>;
  category: Category;
  entries: readonly Entry[];
  activeTag: Option.Option<string>;
  starCounts: StarCounts;
}>): HtmlElement<Msg, "div"> => {
  const counts = tagCounts(entries);
  const shown = withTag(activeTag)(entries);
  const ideas = pipe(
    shown,
    Arr.filter(({ status }) => status === "idea"),
  );
  const listed = pipe(
    shown,
    Arr.filter(({ status }) => status !== "idea"),
  );
  const filter = pipe(
    Option.liftPredicate(counts, Arr.isReadonlyArrayNonEmpty),
    Option.map((found) => TagFilter({ html, activeTag, counts: found, hrefOf: hrefOf(category) })),
    Option.getOrNull,
  );
  return html.div
    .class("xl:collection-columns flex flex-col gap-8 xl:grid xl:items-start")
    .attr("data-wide", "")
    .children(
      html.h1.class("sr-only").children(categoryMeta[category].title),
      filter,
      html.div
        .class("flex min-w-0 flex-col gap-16 xl:col-start-2 xl:row-start-1")
        .children(
          EntryList({ html, entries: listed, starCounts }),
          IdeaList({ html, ideas, starCounts }),
        ),
    );
};

const isCards = (category: Category): boolean => categoryMeta[category].layout === "cards";

const CollectionPageNoDeps = Html.component({
  name: "CollectionPage",
  props: Schema.Struct({ category: CategorySchema, tag: Schema.optional(Schema.String) }),
  model: Schema.Struct({}),
  message: Schema.Never,
  queries: {
    counts: {
      query: ReadCounts,
      args: ({ props }) =>
        Option.getOrUndefined(
          Option.liftPredicate(props.category, isCards).pipe(
            Option.flatMap((category) => Option.fromUndefinedOr(onlyInBrowser({ category }))),
          ),
        ),
    },
  },
}).make({
  init: () => ({}),
  update: (step) => step.model,
  view: (html) => {
    const { category, tag } = html.props;
    const entries = collectionOf(category);
    if (!isCards(category)) {
      return FeedView({ html, category, entries });
    }
    const starCounts = AsyncResult.match(html.queries.counts, {
      onInitial: (): StarCounts => Option.none(),
      onFailure: (): StarCounts => Option.none(),
      onSuccess: ({ value }) => countsOf(value),
    });
    return CardsView({
      html,
      category,
      entries,
      activeTag: Option.fromUndefinedOr(tag),
      starCounts,
    });
  },
});

/** @stability experimental */
export const CollectionPage = CollectionPageNoDeps.pipe(Component.provide(starsLayer));
