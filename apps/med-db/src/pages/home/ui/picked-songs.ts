import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array as Arr, pipe } from "effect";

import type { Pickup } from "#/entities/catalog/index.ts";
import { SongLink } from "#/entities/song/index.ts";
import { PillItem } from "#/shared/ui/index.ts";

/**
 * The drawn songs as a row of links.
 *
 * @stability experimental
 */
export const PickedSongs = <Msg>(
  html: Html.H<Msg>,
  songs: Pickup["songs"],
): HtmlElement<Msg, "ul"> => {
  const pills = pipe(
    songs,
    Arr.map((song) => PillItem(html).key(song.id.toString()).children(SongLink(html, song))),
  );
  return html.ul.class("flex flex-wrap gap-2").attr("role", "list").children(pills);
};
