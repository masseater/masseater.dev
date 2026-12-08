import { Schema } from "effect";
import { Command, Component, Router } from "effect/ui";
import { Html } from "effect/ui/html";

import { LoadDay, LoadMeta, LoadShard, LoadTable } from "#/shared/api/index.ts";
import { AppRoute, RankingRoute } from "#/shared/config/index.ts";
import { shardsOf, toggled } from "#/shared/expand-song/index.ts";

import { DataLayer, dayArgs } from "./ranking-data.ts";
import { RankingMain } from "./ranking-main.ts";
import { RankingMessage } from "./ranking-message.ts";

/** @hime5 nimado.ranking-page.first-page */
const FIRST_PAGE = 1;

const RankingPageNoDeps = Html.component({
  name: "RankingPage",
  props: Schema.Struct({ route: RankingRoute }),
  model: Schema.Struct({ expanded: Schema.Array(Schema.Int) }),
  message: RankingMessage,
  queries: {
    meta: { query: LoadMeta, args: () => ({}) },
    table: { query: LoadTable, args: () => ({}) },
    days: {
      queryMany: LoadDay,
      args: ({ props, queries }) => dayArgs({ meta: queries.meta, search: props.route.search }),
    },
    shards: { queryMany: LoadShard, args: ({ model }) => shardsOf(model.expanded) },
  },
}).make({
  init: () => ({ expanded: [] }),
  update: {
    Picked: (step, { change }) =>
      step.run(
        Router.patchSearch(AppRoute, step.props.route, { ...change, page: FIRST_PAGE }).pipe(
          Command.asNoop,
        ),
      ),
    ToggledSong: (step, { id }) =>
      step.evolve({ expanded: (expanded) => toggled({ expanded, id }) }),
  },
  view: (html, { expanded }) =>
    RankingMain({ html, queries: html.queries, search: html.props.route.search, expanded }),
});

/** @stability experimental */
export const RankingPage = RankingPageNoDeps.pipe(Component.provide(DataLayer, { server: false }));
