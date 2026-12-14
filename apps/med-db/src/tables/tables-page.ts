import { Stack } from "@masseater.dev/plover/ui";
import { Match, Option, Predicate, Schema, pipe } from "effect";
import { Html } from "effect/ui/html";

import { filterPeople, filterSongs } from "#/catalog-views/index.ts";
import { messages } from "#/messages.ts";
import { ListMessage, ListModel, listInit, listUpdate } from "#/model/index.ts";
import { ReadPeople, ReadSongs } from "#/read-catalog/index.ts";
import { AppRoute } from "#/routes/index.ts";
import { FilteredList, PageTitle } from "#/ui/index.ts";

import { PeopleTable, SongsTable } from "./catalog-tables.ts";

const tables = () =>
  ({
    Songs: {
      title: messages.text("songsTitle"),
      description: messages.text("songsDescription"),
      label: messages.text("songsFilter"),
    },
    People: {
      title: messages.text("peopleTitle"),
      description: messages.text("peopleDescription"),
      label: messages.text("peopleFilter"),
    },
  }) as const;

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
    const TABLES = tables();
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
    return Stack(html.div, { gap: "lg" }).children(PageTitle(html, table), list);
  },
});
