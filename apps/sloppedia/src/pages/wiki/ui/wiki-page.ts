import type { View } from "@effect/ui";
import type { Html, HtmlHead } from "@effect/ui/html";
import { ArticleView, CategoriesView, MainView, headingsOf } from "@masseater.dev/sloppedia";
import type { Article } from "@masseater.dev/sloppedia";
import { Array as Arr, Option, pipe } from "effect";
import { AsyncResult } from "effect/reactivity";

import { articleBody, findLoadedBody } from "#/entities/article/index.ts";
import { articleHead, categoriesHead, mainHead, notFoundHead } from "#/pages/wiki/model/head.ts";
import { AppRoute } from "#/shared/config/index.ts";
import { wiki } from "#/shared/wiki/index.ts";

import { NotFoundView } from "./not-found-view.ts";

type Route = typeof AppRoute.Type;

type Articles = AsyncResult.AsyncResult<readonly Article[]>;

type Loaded = AsyncResult.AsyncResult<boolean>;

const articlesOf = (articles: Articles): readonly Article[] =>
  AsyncResult.match(articles, {
    onInitial: Arr.empty,
    onFailure: Arr.empty,
    onSuccess: ({ value }) => value,
  });

const findArticle = (articles: Articles, slug: string): Option.Option<Article> =>
  articles.pipe(
    articlesOf,
    Arr.findFirst((article) => article.slug === slug),
  );

const articleView = <Msg>(html: Html.H<Msg>, article: Article): View.Children<Msg, never> =>
  Option.match(findLoadedBody(article.slug), {
    onNone: () => [ArticleView({ html, config: wiki, article, headings: [], body: [] })],
    onSome: (body) => [
      ArticleView({
        html,
        config: wiki,
        article,
        headings: headingsOf(body.tableOfContents),
        body: articleBody({ html, body }),
      }),
    ],
  });

/** @stability experimental */
export const wikiPage = <Msg>({
  html,
  route,
  articles,
  loaded,
}: Readonly<{
  html: Html.H<Msg>;
  route: Route;
  articles: Articles;
  loaded: Loaded;
}>): View.Children<Msg, never> =>
  AppRoute.match(route, {
    Main: () => [MainView({ html, config: wiki, articles: articlesOf(articles) })],
    Categories: () => [CategoriesView({ html, config: wiki, articles: articlesOf(articles) })],
    Article: ({ params }) =>
      pipe(
        findArticle(articles, params.slug),
        Option.filter(() => AsyncResult.isSuccess(loaded)),
        Option.match({
          onNone: () => [NotFoundView({ html })],
          onSome: (article) => articleView(html, article),
        }),
      ),
    NotFound: () => [NotFoundView({ html })],
    Unknown: () => [NotFoundView({ html })],
  });

/** @stability experimental */
export const wikiHead = ({
  route,
  articles,
}: Readonly<{ route: Route; articles: Articles }>): readonly HtmlHead.Entry[] =>
  AppRoute.match(route, {
    Main: () => mainHead,
    Categories: () => categoriesHead,
    Article: ({ params }) =>
      Option.match(findArticle(articles, params.slug), {
        onNone: () => notFoundHead,
        onSome: articleHead,
      }),
    NotFound: () => notFoundHead,
    Unknown: () => notFoundHead,
  });

/** @stability experimental */
export const slugOf = (route: Route): Option.Option<string> =>
  AppRoute.match(route, {
    Main: () => Option.none(),
    Categories: () => Option.none(),
    Article: ({ params }) => Option.some(params.slug),
    NotFound: () => Option.none(),
    Unknown: () => Option.none(),
  });
