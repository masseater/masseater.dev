import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array as Arr, pipe } from "effect";
import type { Html } from "effect/ui/html";

import type { PersonSummary, SongSummary } from "#/shared/catalog-views/index.ts";
import { PersonLink } from "#/shared/person/index.ts";
import { SongLink } from "#/shared/song/index.ts";
import { Cell, DataTable, Row } from "#/shared/ui/index.ts";
import type { HtmlRow } from "#/shared/ui/index.ts";

/** @hime5 med-db.catalog-tables.song-headings */
const SONG_HEADINGS = ["曲", "アーティスト", "使用メドレー"];

const songRow = <Msg>(html: Html.H<Msg>, song: SongSummary): HtmlRow<Msg> =>
  Row(html)
    .key(song.id.toString())
    .children(
      Cell(html, "default").children(SongLink(html, song)),
      Cell(html, "muted").children(song.artist ?? ""),
      Cell(html, "count").children(`${song.useCount.toString()} 本`),
    );

/** @stability experimental */
export const SongsTable = <Msg>(
  html: Html.H<Msg>,
  { label, songs }: Readonly<{ label: string; songs: readonly SongSummary[] }>,
): HtmlElement<Msg, "section"> => {
  const rows = pipe(
    songs,
    Arr.map((song) => songRow(html, song)),
  );
  return DataTable(html, { label, headings: SONG_HEADINGS, rows });
};

/** @hime5 med-db.catalog-tables.person-headings */
const PERSON_HEADINGS = ["名前", "担当パート"];

const personRow = <Msg>(html: Html.H<Msg>, person: PersonSummary): HtmlRow<Msg> =>
  Row(html)
    .key(person.id.toString())
    .children(
      Cell(html, "default").children(PersonLink(html, person)),
      Cell(html, "count").children(`${person.creditCount.toString()} パート`),
    );

/** @stability experimental */
export const PeopleTable = <Msg>(
  html: Html.H<Msg>,
  { label, people }: Readonly<{ label: string; people: readonly PersonSummary[] }>,
): HtmlElement<Msg, "section"> => {
  const rows = pipe(
    people,
    Arr.map((person) => personRow(html, person)),
  );
  return DataTable(html, { label, headings: PERSON_HEADINGS, rows });
};
