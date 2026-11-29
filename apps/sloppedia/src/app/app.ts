import { Component, Router, UiSchema } from "@effect/ui";
import { Html } from "@effect/ui/html";
import { WikiLayout } from "@masseater.dev/sloppedia";
import { Layer, Option, Schema } from "effect";

import { ListArticles, LoadBody } from "#/entities/article/index.ts";
import { rootHead, slugOf, wikiHead, wikiPage } from "#/pages/wiki/index.ts";
import { AppRoute } from "#/shared/config/index.ts";
import { wiki } from "#/shared/wiki/index.ts";

const AppMessage = UiSchema.TaggedEnum({ ChangedRoute: { route: AppRoute } });

const AppNoDeps = Html.component({
  name: "App",
  props: Schema.Struct({ route: AppRoute }),
  model: Schema.Struct({ route: AppRoute }),
  message: AppMessage,
  queries: {
    articles: { query: ListArticles, args: () => ({}) },
    loaded: {
      query: LoadBody,
      args: ({ model }) =>
        Option.getOrUndefined(Option.map(slugOf(model.route), (slug) => ({ slug }))),
    },
  },
}).make({
  init: (step) => ({ route: step.props.route }),
  update: { ChangedRoute: (step, { route }) => step.set({ route }) },
  subscriptions: ({ model }) => [
    Router.subscription(AppRoute, model.route, (route) => AppMessage.ChangedRoute({ route })),
  ],
  head: ({ model, queries }) => [
    ...rootHead,
    ...wikiHead({ route: model.route, articles: queries.articles }),
  ],
  view: (html, { route }) =>
    WikiLayout({
      html,
      config: wiki,
      children: wikiPage({
        html,
        route,
        articles: html.queries.articles,
        loaded: html.queries.loaded,
      }),
    }),
});

/** @stability experimental */
export const App = AppNoDeps.pipe(
  Component.provide(Layer.mergeAll(ListArticles.layer, LoadBody.layer)),
);
