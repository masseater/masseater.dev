import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { SongDetail } from "@masseater.dev/nimado";
import type { Option } from "effect";

import type { Ranked } from "#/entities/ranking/index.ts";

import { SummaryRow } from "./summary-row.ts";
import { VideoRow } from "./video-row.ts";

/** @stability experimental */
export const SongRows = <Msg>({
  html,
  entry,
  rank,
  youtube,
  open,
  song,
  onToggle,
}: Readonly<{
  html: Html.H<Msg>;
  entry: Ranked;
  rank: number;
  youtube: boolean;
  open: boolean;
  song: Option.Option<typeof SongDetail.Type>;
  onToggle: Msg;
}>): readonly HtmlElement<Msg, "tr">[] => {
  const summary = SummaryRow({ html, entry, rank, open, onToggle, youtube }).key(
    `song-${entry.id.toString()}`,
  );
  if (!open) {
    return [summary];
  }
  return [
    summary,
    VideoRow({ html, id: entry.id, youtube, song }).key(`videos-${entry.id.toString()}`),
  ];
};
