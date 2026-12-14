import { List, Split, Stack, Surface, Visible } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Mount } from "effect/ui";
import type { Html } from "effect/ui/html";

import { SectionButtons, SongPlayer, Transport, isPlaying } from "#/play-song/index.ts";
import type { PlaybackValue, PlayerEventValue } from "#/play-song/index.ts";

import { Lanes } from "./lane.ts";
import { SectionStrip } from "./section-strip.ts";

/** @stability experimental */
export type ArrangementHandlers<Msg> = Readonly<{
  onToggle: Msg;
  onSeek: (time: number) => Msg;
  onPlayed: (event: PlayerEventValue) => Msg;
}>;

const Board = <Msg>({
  html,
  position,
}: Readonly<{ html: Html.H<Msg>; position: number }>): HtmlElement<Msg, "div"> => {
  const strip = Split(html.li, { width: "xs", gap: "none" }).children(
    Visible(html.div, { from: "md" }),
    SectionStrip({ html, position }),
  );
  return Surface(html.div, { padding: "none" }).children(
    List(html.ul, { divided: true, gap: "none" }).children(strip, ...Lanes({ html, position })),
  );
};

/** @stability experimental */
export const Arrangement = <Msg>({
  html,
  playback,
  onToggle,
  onSeek,
  onPlayed,
}: Readonly<{ html: Html.H<Msg>; playback: PlaybackValue }> &
  ArrangementHandlers<Msg>): HtmlElement<Msg, "section"> =>
  Stack(html.section, { gap: "sm" })
    .onMount(SongPlayer({ run: playback.run }).pipe(Mount.map((event) => onPlayed(event))))
    .children(
      Transport({
        html,
        position: playback.position,
        playing: isPlaying(playback),
        onToggle,
      }),
      SectionButtons({ html, onSeek }),
      Board({ html, position: playback.position }),
    );
