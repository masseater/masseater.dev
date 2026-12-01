import { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array as Arr, Schema, pipe } from "effect";

import { filterSongs } from "#/entities/catalog/index.ts";
import type { SongSummary } from "#/entities/catalog/index.ts";
import { SongLink } from "#/entities/song/index.ts";
import { ReadSongs } from "#/features/read-catalog/index.ts";
import { REVEAL_STEP, revealMore } from "#/shared/lib/revealed.ts";
import { ListMessage, ListModel, searchingFor } from "#/shared/model/index.ts";
import { AppRoute } from "#/shared/routes/index.ts";
import { Cell, DataTable, FilteredList, PageTitle, Row } from "#/shared/ui/index.ts";
import type { HtmlRow } from "#/shared/ui/index.ts";

const TITLE = "曲";
const DESCRIPTION = "素材として使われた曲の一覧です。使われた本数の多い順に並びます。";
const FILTER_LABEL = "曲名・アーティスト・別表記";
const HEADINGS = ["曲", "アーティスト", "使用メドレー"];

const songRow = <Msg>(html: Html.H<Msg>, song: SongSummary): HtmlRow<Msg> =>
  Row(html)
    .key(song.id.toString())
    .children(
      Cell(html, "default").children(SongLink(html, song)),
      Cell(html, "muted").children(song.artist ?? ""),
      Cell(html, "count").children(`${song.useCount.toString()} 本`),
    );

const songsTable = <Msg>(
  html: Html.H<Msg>,
  songs: readonly SongSummary[],
): HtmlElement<Msg, "section"> => {
  const rows = pipe(
    songs,
    Arr.map((song) => songRow(html, song)),
  );
  return DataTable(html, { label: TITLE, headings: HEADINGS, rows });
};

/** @stability experimental */
export const SongsPage = Html.component({
  name: "SongsPage",
  props: Schema.Struct({ route: AppRoute.subset(["Songs"]) }),
  model: ListModel,
  message: ListMessage,
  queries: { songs: { query: ReadSongs, args: () => ({}) } },
}).make({
  init: () => ({ shown: REVEAL_STEP }),
  update: {
    ReachedEnd: (step) => step.evolve({ shown: revealMore }),
    TypedKeyword: (step, { keyword }) =>
      step.evolve({ shown: () => REVEAL_STEP }).run(searchingFor(step.props.route, keyword)),
    SubmittedKeyword: (step) => step.model,
  },
  view: (html, model) => {
    const { search } = html.props.route;
    const list = FilteredList(html, {
      label: FILTER_LABEL,
      keyword: search.keyword,
      result: html.queries.songs,
      filter: filterSongs(search),
      shown: model.shown,
      render: (songs) => songsTable(html, songs),
    });
    return html.div
      .class("flex flex-col gap-6")
      .children(PageTitle(html, { title: TITLE, description: DESCRIPTION }), list);
  },
});
