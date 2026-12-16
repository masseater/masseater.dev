import { Icon } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { clock } from "@r_masseater/quinvaro";
import { Array as Arr, pipe } from "effect";
import { ExternalLink } from "lucide";

import { Asked } from "#/ask-claude/index.ts";
import type { Request } from "#/project/index.ts";
import { keyName, sourceUrl } from "#/song/index.ts";
import type { Song } from "#/song/index.ts";
import type { SongsMessage } from "#/songs/messages.ts";

import { Heat, HotChips } from "./song-cells.ts";
import type { Listing, Markup } from "./song-cells.ts";

/** @hime5 nembrook.song-table.heads */
const HEADS = ["曲", "原曲 BPM", "キー", "長さ", "再生が集まる所", "熱い所"] as const;

/** @hime5 nembrook.song-table.rest */
const REST = "5";

/** @hime5 nembrook.songs.song-table.row */
type Row = HtmlElement<SongsMessage, "tr">;

/**
 * @stability experimental
 * @hime5 nembrook.songs.song-table.table
 */
export interface Table extends Listing {
  readonly songs: readonly Song[];
  readonly waiting: readonly Request[];
}

const Title = (html: Markup, song: Song): HtmlElement<SongsMessage, "th"> => {
  const icon = Icon(html, { node: ExternalLink });
  const link = html.a
    .attrs({ href: sourceUrl(song), target: "_blank", rel: "noopener" })
    .children(song.title, icon);
  return html.th.attr("scope", "row").children(link);
};

const SongRow = ({ html, library, playback }: Table, song: Song): Row => {
  const chips = HotChips({ html, song, parts: library.hot(song.key), playback });
  const strip = Heat({ html, song });
  return html.tr
    .key(song.key)
    .children(
      Title(html, song),
      html.td.class("m").children(String(song.bpm)),
      html.td(keyName(song)),
      html.td.class("m").children(clock(song.duration)),
      html.td.class("strip").children(strip),
      html.td(chips),
    );
};

const WaitingRow = (html: Markup, request: Request): Row => {
  const asked = Asked({ html, request });
  return html.tr.key(request.id).children(
    html.th
      .attr("scope", "row")
      .class("wait")
      .children(request.url ?? ""),
    html.td.attr("colspan", REST).children(asked),
  );
};

const Head = (html: Markup): HtmlElement<SongsMessage, "thead"> => {
  const cells = pipe(
    HEADS,
    Arr.map((head) => html.th.key(head).attr("scope", "col").children(head)),
  );
  return html.thead(html.tr(cells));
};

/** @stability experimental */
export const SongTable = (table: Table): HtmlElement<SongsMessage, "div"> => {
  const { html, songs, waiting } = table;
  const rows = pipe(
    songs,
    Arr.map((song) => SongRow(table, song)),
  );
  const asked = pipe(
    waiting,
    Arr.map((request) => WaitingRow(html, request)),
  );
  const body = html.tbody(rows, asked);
  const whole = html.table.class("songs").children(Head(html), body);
  return html.div.class("scroll").children(whole);
};
