import { Cluster, Stack } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Array as Arr, pipe } from "effect";
import type { Html } from "effect/ui/html";

import type { SearchResults } from "#/catalog-views/index.ts";
import { PersonLink } from "#/person/index.ts";
import { SongLink } from "#/song/index.ts";
import { messages, PillItem, Titled } from "#/ui/index.ts";
import { VideoList, uploaderOf } from "#/video/index.ts";

const pills = <Msg>(
  html: Html.H<Msg>,
  items: readonly HtmlElement<Msg, "a">[],
): HtmlElement<Msg, "ul"> => {
  const listed = pipe(
    items,
    Arr.map((item, index) => PillItem(html).key(index.toString()).children(item)),
  );
  return Cluster(html.ul, { gap: "sm" }).attr("role", "list").children(listed);
};

/** @stability experimental */
export const SearchResultList = <Msg>(
  html: Html.H<Msg>,
  { songs, videos, people }: SearchResults,
): HtmlElement<Msg, "div"> => {
  const songLinks = pipe(
    songs,
    Arr.map((song) => SongLink(html, { id: song.id, title: `♪ ${song.title}` })),
  );
  const personLinks = pipe(
    people,
    Arr.map((person) => PersonLink(html, person)),
  );
  return Stack(html.div, { gap: "xl" }).children(
    Titled(
      html,
      { title: messages.text("songsTitle"), count: songs.length },
      pills(html, songLinks),
    ),
    Titled(
      html,
      { title: messages.text("videosTitle"), count: videos.length },
      VideoList(html, { videos, describe: uploaderOf }),
    ),
    Titled(
      html,
      { title: messages.text("peopleTitle"), count: people.length },
      pills(html, personLinks),
    ),
  );
};
