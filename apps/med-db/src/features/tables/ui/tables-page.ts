import { Match, Option, Predicate, Schema, pipe } from "effect";
import { Html } from "effect/ui/html";

import { filterPeople, filterSongs } from "#/shared/catalog-views/index.ts";
import { ListMessage, ListModel, listInit, listUpdate } from "#/shared/model/index.ts";
import { ReadPeople, ReadSongs } from "#/shared/read-catalog/index.ts";
import { AppRoute } from "#/shared/routes/index.ts";
import { FilteredList, PageTitle } from "#/shared/ui/index.ts";

import { PeopleTable, SongsTable } from "./catalog-tables.ts";

/** @hime5 med-db.tables-page.tables */
const TABLES = {
  Songs: {
    title: "曲",
    description: "素材として使われた曲の一覧です。使われた本数の多い順に並びます。",
    label: "曲名・アーティスト・別表記",
  },
  People: { title: "担当者", description: "パートを担当した人の一覧です。", label: "名前・別名義" },
} as const;

/** @stability experimental */
export const TablesPage = Html.component({
  name: "TablesPage",
  props: Schema.Struct({ route: AppRoute.subset(["Songs", "People"]) }),
  model: ListModel,
  message: ListMessage,
  queries: {
    songs: {
      query: ReadSongs,
      args: ({ props }) =>
        pipe(
          Option.liftPredicate(props.route, Predicate.isTagged("Songs")),
          Option.map(() => ({})),
          Option.getOrUndefined,
        ),
    },
    people: {
      query: ReadPeople,
      args: ({ props }) =>
        pipe(
          Option.liftPredicate(props.route, Predicate.isTagged("People")),
          Option.map(() => ({})),
          Option.getOrUndefined,
        ),
    },
  },
}).make({
  init: listInit,
  update: listUpdate,
  view: (html, { shown }) => {
    const { route } = html.props;
    const table = Match.valueTags(route, {
      Songs: () => TABLES.Songs,
      People: () => TABLES.People,
    });
    const list = Match.valueTags(route, {
      Songs: ({ search }) =>
        FilteredList(html, {
          label: TABLES.Songs.label,
          keyword: search.keyword,
          result: html.queries.songs,
          filter: filterSongs(search),
          shown,
          render: (songs) => SongsTable(html, { label: TABLES.Songs.title, songs }),
        }),
      People: ({ search }) =>
        FilteredList(html, {
          label: TABLES.People.label,
          keyword: search.keyword,
          result: html.queries.people,
          filter: filterPeople(search),
          shown,
          render: (people) => PeopleTable(html, { label: TABLES.People.title, people }),
        }),
    });
    return html.div.class("flex flex-col gap-6").children(PageTitle(html, table), list);
  },
});
