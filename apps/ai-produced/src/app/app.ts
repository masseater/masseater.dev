import { Router, UiSchema } from "@effect/ui";
import { Html } from "@effect/ui/html";
import type { HtmlHead } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Option, Schema } from "effect";

import { songOf } from "#/entities/song/index.ts";
import { NotFoundView } from "#/pages/not-found/index.ts";
import { SongListView, songListHead } from "#/pages/song-list/index.ts";
import { SongView, songHead } from "#/pages/song/index.ts";
import { AppRoute } from "#/shared/config/index.ts";
import { notFoundHead, rootHead } from "#/shared/lib/index.ts";

type AppRouteType = typeof AppRoute.Type;

const AppMessage = UiSchema.TaggedEnum({ ChangedRoute: { route: AppRoute } });

const pageHeadOf = (route: AppRouteType): readonly HtmlHead.Entry[] =>
  AppRoute.match(route, {
    List: () => songListHead,
    Song: ({ params }) => songHead(params.slug),
    NotFound: () => notFoundHead,
    Unknown: () => notFoundHead,
  });

const pageOf = <Msg>(
  html: Html.H<Msg>,
  route: AppRouteType,
): HtmlElement<Msg, "div"> | HtmlElement<Msg, "main"> =>
  AppRoute.match(route, {
    List: () => SongListView(html),
    Song: ({ params }) =>
      Option.match(songOf(params.slug), {
        onNone: () => NotFoundView(html),
        onSome: ({ slug }) => SongView({ html, slug }),
      }),
    NotFound: () => NotFoundView(html),
    Unknown: () => NotFoundView(html),
  });

/** @stability experimental */
export const App = Html.component({
  name: "App",
  props: Schema.Struct({ route: AppRoute }),
  model: AppRoute,
  message: AppMessage,
}).make({
  init: (step) => step.props.route,
  update: { ChangedRoute: (step, { route }) => step.set(route) },
  subscriptions: ({ model }) => [
    Router.subscription(AppRoute, model, (route) => AppMessage.ChangedRoute({ route })),
  ],
  head: ({ model }) => [...rootHead, ...pageHeadOf(model)],
  view: pageOf,
});
