import { shownList, verbatim } from "@masseater.dev/plover";
import { Heading, Link, List, Page, Text } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { CHARACTERS } from "@thumb-mosaic/mosaic";
import { Array, Layer, Option, Schema, pipe } from "effect";
import { FetchHttpClient } from "effect/http";
import { Component } from "effect/ui";
import { Html } from "effect/ui/html";

import { AppRoute, CreditsRoute, messages } from "#/config/index.ts";
import { LoadCredits, loadCreditsLayer } from "#/credits/load-credits.ts";

import { CreditsList } from "./credits-list.ts";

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
    Array.map((line) => html.li.key(line).children(verbatim(line))),
  );

/** @hime5 mosaic.credits-page.data-layer */
const DataLayer = loadCreditsLayer.pipe(Layer.provide(FetchHttpClient.layer));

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
    const back = Link(html, {
      href: AppRoute.print(AppRoute.Mosaic({ params, search: { seed: search.seed } })),
    });
    return Text(Page(html.main, { width: "md", gap: "md", padding: "lg" }), {
      size: "sm",
    }).children(
      back.children(messages.text("backToMosaic")),
      Heading(html, { level: 1 }).children(messages.text("credits")),
      Text(List(html.ul, { gap: "xs" }), { quiet: true })
        .attrs({ role: "list" })
        .children(sourceItems({ html, slug: params.slug })),
      list,
    );
  },
});

/** @stability experimental */
export const CreditsPage = CreditsPageNoDeps.pipe(Component.provide(DataLayer, { server: false }));
