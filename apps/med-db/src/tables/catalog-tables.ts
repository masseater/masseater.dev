import type { HtmlElement } from "@masseater.dev/effect-ui";
import { verbatim } from "@masseater.dev/plover";
import type { LocalizedText } from "@masseater.dev/plover";
import { Array as Arr, pipe } from "effect";
import type { Html } from "effect/ui/html";

import type { PersonSummary, SongSummary } from "#/catalog-views/index.ts";
import { messages } from "#/messages.ts";
import { PersonLink } from "#/person/index.ts";
import { SongLink } from "#/song/index.ts";
import { Cell, DataTable, Row } from "#/ui/index.ts";
import type { HtmlRow } from "#/ui/index.ts";

const songHeadings = (): readonly LocalizedText[] => [
  messages.text("songsTitle"),
  messages.text("artist"),
  messages.text("usedIn"),
];

const songRow = <Msg>(html: Html.H<Msg>, song: SongSummary): HtmlRow<Msg> =>
  Row(html)
    .key(song.id.toString())
    .children(
      Cell(html, "default").children(SongLink(html, song)),
      Cell(html, "muted").children(verbatim(song.artist ?? "")),
      Cell(html, "count").children(messages.text("medleyCount", { count: song.useCount })),
    );

/** @stability experimental */
export const SongsTable = <Msg>(
  html: Html.H<Msg>,
  { label, songs }: Readonly<{ label: LocalizedText; songs: readonly SongSummary[] }>,
): HtmlElement<Msg, "section"> => {
  const rows = pipe(
    songs,
    Arr.map((song) => songRow(html, song)),
  );
  return DataTable(html, { label, headings: songHeadings(), rows });
};

const personHeadings = (): readonly LocalizedText[] => [
  messages.text("name"),
  messages.text("creditedParts"),
];

const personRow = <Msg>(html: Html.H<Msg>, person: PersonSummary): HtmlRow<Msg> =>
  Row(html)
    .key(person.id.toString())
    .children(
      Cell(html, "default").children(PersonLink(html, person)),
      Cell(html, "count").children(messages.text("partCount", { count: person.creditCount })),
    );

/** @stability experimental */
export const PeopleTable = <Msg>(
  html: Html.H<Msg>,
  { label, people }: Readonly<{ label: LocalizedText; people: readonly PersonSummary[] }>,
): HtmlElement<Msg, "section"> => {
  const rows = pipe(
    people,
    Arr.map((person) => personRow(html, person)),
  );
  return DataTable(html, { label, headings: personHeadings(), rows });
};
