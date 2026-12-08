import { RouteLink } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { shownList } from "@masseater.dev/plover";
import { CHARACTERS } from "@thumb-mosaic/mosaic";
import { Array, Layer, Option, Schema, pipe } from "effect";
import { FetchHttpClient } from "effect/http";
import { Component } from "effect/ui";
import { Html } from "effect/ui/html";

import { LoadCredits } from "#/features/credits/api/load-credits.ts";
import { AppRoute, CreditsRoute } from "#/shared/config/index.ts";

import { CreditsList } from "./credits-list.ts";

/** @hime5 mosaic.credits-page.heading */
const HEADING = "クレジット";

/** @hime5 mosaic.credits-page.back */
const BACK = "モザイクに戻る";

/** @hime5 mosaic.credits-page.sources */
const SOURCES = [
  "VocaDB API",
  "YouTube API",
  "i.ytimg.com",
  "ニコニコ動画API",
  "nicovideo.cdn.nimg.jp",
] as const;

const creditOf = (slug: string): readonly string[] =>
  pipe(
    Array.findFirst(CHARACTERS, (character) => character.slug === slug),
    Option.map((character) => [character.credit]),
    Option.getOrElse((): readonly string[] => []),
  );

const sourceItems = <Msg>({
  html,
  slug,
}: Readonly<{ html: Html.H<Msg>; slug: string }>): readonly HtmlElement<Msg, "li">[] =>
  pipe(
    [...creditOf(slug), ...SOURCES],
    Array.map((line) => html.li.key(line).children(line)),
  );

/** @hime5 mosaic.credits-page.data-layer */
const DataLayer = LoadCredits.layer.pipe(Layer.provide(FetchHttpClient.layer));

const CreditsPageNoDeps = Html.component({
  name: "CreditsPage",
  props: Schema.Struct({ route: CreditsRoute }),
  model: Schema.Struct({}),
  message: Schema.Never,
  queries: {
    credits: {
      query: LoadCredits,
      args: ({ props }) => ({ slug: props.route.params.slug, seed: props.route.search.seed }),
    },
  },
}).make({
  init: () => ({}),
  update: (step) => step.model,
  view: (html) => {
    const { params, search } = html.props.route;
    const list = shownList(html.queries.credits, {
      loading: () => [],
      failed: () => [],
      empty: () => [],
      ready: (tiles) => [CreditsList({ html, tiles })],
    });
    return html.main.class("mx-auto flex max-w-3xl flex-col gap-4 p-6 text-sm sm:p-8").children(
      RouteLink({
        html,
        routes: AppRoute,
        route: AppRoute.Mosaic({ params, search: { seed: search.seed } }),
      })
        .class("self-start underline underline-offset-2")
        .children(BACK),
      html.h1.class("text-2xl font-bold").children(HEADING),
      html.ul
        .class("text-muted-foreground flex flex-col gap-1")
        .attrs({ role: "list" })
        .children(sourceItems({ html, slug: params.slug })),
      list,
    );
  },
});

/** @stability experimental */
export const CreditsPage = CreditsPageNoDeps.pipe(Component.provide(DataLayer, { server: false }));
