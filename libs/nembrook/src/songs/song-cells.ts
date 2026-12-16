import type { HtmlElement } from "@masseater.dev/plover/ui";
import { clock } from "@r_masseater/quinvaro";
import { Array as Arr, Option, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { PlayButton } from "#/preview-audio/index.ts";
import type { AnyPlayback } from "#/preview-audio/index.ts";
import { barSeconds } from "#/song/index.ts";
import type { HotPart, Library, Song } from "#/song/index.ts";
import { SongsPageMessage, spotId } from "#/songs/messages.ts";
import type { SongsMessage } from "#/songs/messages.ts";

/** @hime5 nembrook.song-cells.percent */
const PERCENT = 100;

/**
 * @stability experimental
 * @hime5 nembrook.songs.song-cells.markup
 */
export type Markup = Html.H<SongsMessage>;

/**
 * @stability experimental
 * @hime5 nembrook.songs.song-cells.listing
 */
export interface Listing {
  readonly html: Markup;
  readonly library: Library;
  readonly playback: AnyPlayback;
}

/**
 * @stability experimental
 * @hime5 nembrook.songs.song-cells.chips
 */
export interface Chips {
  readonly html: Markup;
  readonly song: Song;
  readonly parts: readonly HotPart[];
  readonly playback: AnyPlayback;
}

const Bar = (html: Markup, song: Song, bar: number): HtmlElement<SongsMessage, "i"> => {
  const height = `${Math.round((song.rank[bar] ?? PERCENT) * PERCENT)}%`;
  const clicked = SongsPageMessage.ClickedSpot({ key: song.key, bar, part: "heat" });
  return html.i.key(String(bar)).style({ height }).on("click", clicked);
};

/** @stability experimental */
export const Heat = ({
  html,
  song,
}: Readonly<{ html: Markup; song: Song }>): HtmlElement<SongsMessage, "div"> => {
  const bars = pipe(
    Arr.range(Number(false), song.bars.length - Number(true)),
    Arr.map((bar) => Bar(html, song, bar)),
  );
  return html.div
    .class("heat")
    .attrs({ role: "img", "aria-label": `${song.title} の再生が集まる所` })
    .children(bars);
};

const Chip = (
  { html, song, playback }: Chips,
  part: HotPart,
): HtmlElement<SongsMessage, "button"> => {
  const spot = { key: song.key, bar: part.bar, part: "hot" } as const;
  const at = clock(barSeconds({ song, bar: part.bar }));
  const button = PlayButton({
    html,
    playback,
    id: spotId(spot),
    label: `${song.title} ${at} を聴く`,
    text: Option.some(at),
    onPress: SongsPageMessage.ClickedSpot(spot),
  });
  return button.key(String(part.bar));
};

/** @stability experimental */
export const HotChips = (chips: Chips): HtmlElement<SongsMessage, "div"> => {
  const buttons = pipe(
    chips.parts,
    Arr.map((part) => Chip(chips, part)),
  );
  return chips.html.div.class("chips").children(buttons);
};
