import type { SongDetail } from "@masseater.dev/nimado";
import { TableCell, TableRow } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import type { Option } from "effect";
import type { Html } from "effect/ui/html";

import { SongVideos } from "./song-videos.ts";

/** @hime5 nimado.video-row.nico-columns */
const NICO_COLUMNS = 2;

/** @hime5 nimado.video-row.youtube-columns */
const YOUTUBE_COLUMNS = 2;

const spanOf = (youtube: boolean): number => {
  if (youtube) {
    return NICO_COLUMNS + YOUTUBE_COLUMNS;
  }
  return NICO_COLUMNS;
};

/** @stability experimental */
export const VideoRow = <Msg>({
  html,
  id,
  youtube,
  song,
}: Readonly<{
  html: Html.H<Msg>;
  id: number;
  youtube: boolean;
  song: Option.Option<typeof SongDetail.Type>;
}>): HtmlElement<Msg, "tr"> =>
  TableRow(html).children(
    TableCell(html).attr("aria-hidden", "true"),
    TableCell(html)
      .attr("colspan", spanOf(youtube).toString())
      .children(SongVideos({ html, id, song })),
  );
