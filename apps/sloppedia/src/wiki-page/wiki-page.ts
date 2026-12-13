import { shown, shownList } from "@masseater.dev/plover";
import { ArticleView, CategoriesView, MainView, headingsOf } from "@masseater.dev/sloppedia";
import type { Article } from "@masseater.dev/sloppedia";
import { Array as Arr, Function as Fn, Layer, Option, Schema, pipe } from "effect";
import type { AsyncResult } from "effect/reactivity";
import type { View } from "effect/ui";
import { Component } from "effect/ui";
import { Html } from "effect/ui/html";

import {
  ListArticles,
  listArticlesLayer,
  LoadBody,
  loadBodyLayer,
  articleBody,
  findLoadedBody,
} from "#/article/index.ts";
import { wiki } from "#/wiki/index.ts";

import { NotFoundView } from "./not-found-view.ts";

/** @hime5 sloppedia.wiki-page.articles-result */
type Articles = AsyncResult.AsyncResult<readonly Article[]>;

const none = (): readonly Article[] => [];

const articlesOf = (articles: Articles): readonly Article[] =>
  shownList(articles, { loading: none, failed: none, empty: none, ready: Fn.identity });

const findArticle = (articles: Articles, slug: string): Option.Option<Article> =>
  articles.pipe(
    articlesOf,
    Arr.findFirst((article) => article.slug === slug),
  );

const articleView = <Msg>(html: Html.H<Msg>, article: Article): View.Content<Msg> =>
  Option.match(findLoadedBody(article.slug), {
    onNone: () => ArticleView({ html, config: wiki, article, headings: [], body: [] }),
    onSome: (body) =>
      ArticleView({
        html,
        config: wiki,
        article,
        headings: headingsOf(body.tableOfContents),
        body: articleBody({ html, body }),
      }),
  });

/** @hime5 sloppedia.wiki-page.no-model */
const NoModel = Schema.Struct({});

/** @hime5 sloppedia.wiki-page.articles */
const ARTICLES = { articles: { query: ListArticles, args: () => ({}) } } as const;

const MainPageNoDeps = Html.component({
  name: "MainPage",
  model: NoModel,
  message: Schema.Never,
  queries: ARTICLES,
}).make({
  init: () => ({}),
  update: (step) => step.model,
  view: (html) => MainView({ html, config: wiki, articles: articlesOf(html.queries.articles) }),
});

/** @stability experimental */
export const MainPage = MainPageNoDeps.pipe(Component.provide(listArticlesLayer));

const CategoriesPageNoDeps = Html.component({
  name: "CategoriesPage",
  model: NoModel,
  message: Schema.Never,
  queries: ARTICLES,
}).make({
  init: () => ({}),
  update: (step) => step.model,
  view: (html) =>
    CategoriesView({ html, config: wiki, articles: articlesOf(html.queries.articles) }),
});

/** @stability experimental */
export const CategoriesPage = CategoriesPageNoDeps.pipe(Component.provide(listArticlesLayer));

const ArticlePageNoDeps = Html.component({
  name: "ArticlePage",
  props: Schema.Struct({ slug: Schema.String }),
  model: NoModel,
  message: Schema.Never,
  queries: {
    ...ARTICLES,
    loaded: { query: LoadBody, args: ({ props }) => ({ slug: props.slug }) },
  },
}).make({
  init: () => ({}),
  update: (step) => step.model,
  view: (html): View.Content<never> =>
    pipe(
      findArticle(html.queries.articles, html.props.slug),
      Option.filter(() =>
        shown(html.queries.loaded, {
          loading: Fn.constFalse,
          failed: Fn.constFalse,
          ready: Fn.constTrue,
        }),
      ),
      Option.match({
        onNone: (): View.Content<never> => NotFoundView({ html }),
        onSome: (article) => articleView(html, article),
      }),
    ),
});

/** @stability experimental */
export const ArticlePage = ArticlePageNoDeps.pipe(
  Component.provide(Layer.mergeAll(listArticlesLayer, loadBodyLayer)),
);
