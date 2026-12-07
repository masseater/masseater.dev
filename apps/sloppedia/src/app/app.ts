import { Component } from "@effect/ui";
import { Html } from "@effect/ui/html";
import { pathSitePages } from "@masseater.dev/cloudflare-account/path-site-pages";
import { pages } from "@masseater.dev/plover";
import { WikiLayout } from "@masseater.dev/sloppedia";
import { Array as Arr, Effect, Layer, Option, Schema } from "effect";

import { ListArticles, LoadBody, articleSlugs, preloadBody } from "#/entities/article/index.ts";
import { articleTimes, slugOf, wikiHead, wikiPage } from "#/pages/wiki/index.ts";
import { AppRoute, BASE_PATH, site } from "#/shared/config/index.ts";
import { wiki } from "#/shared/wiki/index.ts";

const AppNoDeps = Html.component({
  name: "App",
  props: Schema.Struct({ route: AppRoute }),
  model: Schema.Struct({}),
  message: Schema.Never,
  queries: {
    articles: { query: ListArticles, args: () => ({}) },
    loaded: {
      query: LoadBody,
      args: ({ props }) =>
        slugOf(props.route).pipe(
          Option.map((slug) => ({ slug })),
          Option.getOrUndefined,
        ),
    },
  },
}).make({
  init: () => ({}),
  update: (step) => step.model,
  head: ({ props }) => articleTimes(props.route),
  view: (html) =>
    WikiLayout({
      html,
      config: wiki,
      children: wikiPage({
        html,
        route: html.props.route,
        articles: html.queries.articles,
        loaded: html.queries.loaded,
      }),
    }),
});

const App = AppNoDeps.pipe(Component.provide(Layer.mergeAll(ListArticles.layer, LoadBody.layer)));

/** @stability experimental */
export const app = pages({
  root: App,
  routes: AppRoute,
  ...pathSitePages({ basePath: BASE_PATH, name: site.name, indexed: false }),
  head: wikiHead,
  preload: (route) =>
    Option.match(slugOf(route), { onNone: () => Effect.void, onSome: preloadBody }),
  prerender: [
    AppRoute.print(AppRoute.Main()),
    AppRoute.print(AppRoute.Categories()),
    ...Arr.map(articleSlugs(), (slug) => AppRoute.print(AppRoute.Article({ params: { slug } }))),
  ],
});
