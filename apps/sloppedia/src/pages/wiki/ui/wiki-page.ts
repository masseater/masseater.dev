import type { View } from "@effect/ui";
import type { Html } from "@effect/ui/html";
import { shown, shownList } from "@masseater.dev/plover";
import { ArticleView, CategoriesView, MainView, headingsOf } from "@masseater.dev/sloppedia";
import type { Article } from "@masseater.dev/sloppedia";
import { Array as Arr, Function as Fn, Option, pipe } from "effect";
import type { AsyncResult } from "effect/reactivity";

import { articleBody, findLoadedBody } from "#/entities/article/index.ts";
import { AppRoute } from "#/shared/config/index.ts";
import { wiki } from "#/shared/wiki/index.ts";

import { NotFoundView } from "./not-found-view.ts";

type Route = typeof AppRoute.Type;

type Articles = AsyncResult.AsyncResult<readonly Article[]>;

type Loaded = AsyncResult.AsyncResult<boolean>;

const none = (): readonly Article[] => [];

const articlesOf = (articles: Articles): readonly Article[] =>
  shownList(articles, { loading: none, failed: none, empty: none, ready: Fn.identity });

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
        Option.filter(() =>
          shown(loaded, { loading: Fn.constFalse, failed: Fn.constFalse, ready: Fn.constTrue }),
        ),
        Option.match({
          onNone: () => [NotFoundView({ html })],
          onSome: (article) => articleView(html, article),
        }),
      ),
    Unknown: () => [NotFoundView({ html })],
  });

/** @stability experimental */
export const slugOf = (route: Route): Option.Option<string> =>
  AppRoute.match(route, {
    Main: () => Option.none(),
    Categories: () => Option.none(),
    Article: ({ params }) => Option.some(params.slug),
    Unknown: () => Option.none(),
  });
