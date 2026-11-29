import { Mount } from "@effect/ui";
import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";

import { SectionButtons, SongPlayer, Transport, isPlaying } from "#/features/play-song/index.ts";
import type { PlaybackValue, PlayerEventValue } from "#/features/play-song/index.ts";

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
}: Readonly<{ html: Html.H<Msg>; position: number }>): HtmlElement<Msg, "div"> =>
  html.div
    .class("bg-card border-border overflow-hidden rounded-lg border")
    .children(
      html.div
        .class("flex")
        .children(html.div.class("w-20 shrink-0 sm:w-28"), SectionStrip({ html, position })),
      ...Lanes({ html, position }),
    );

/** @stability experimental */
export const Arrangement = <Msg>({
  html,
  playback,
  onToggle,
  onSeek,
  onPlayed,
}: Readonly<{ html: Html.H<Msg>; playback: PlaybackValue }> &
  ArrangementHandlers<Msg>): HtmlElement<Msg, "section"> =>
  html.section
    .class("flex flex-col gap-3")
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
