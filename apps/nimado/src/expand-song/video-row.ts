import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { SongDetail } from "@masseater.dev/nimado";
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
  html.tr
    .class("border-b")
    .children(
      html.td.attr("aria-hidden", "true"),
      html.td
        .attr("colspan", spanOf(youtube).toString())
        .class("pb-3")
        .children(SongVideos({ html, id, song })),
    );
