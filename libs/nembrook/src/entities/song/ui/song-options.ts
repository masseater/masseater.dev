import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array as Arr, pipe } from "effect";

import type { Song } from "#/entities/song/model/song.ts";

/** @stability experimental */
export const SongOptions = <Msg>({
  html,
  songs,
}: Readonly<{ html: Html.H<Msg>; songs: readonly Song[] }>): readonly HtmlElement<
  Msg,
  "option"
>[] =>
  pipe(
    songs,
    Arr.map((song) => html.option.key(song.key).attr("value", song.key).children(song.title)),
  );
