import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { SongDetail } from "@masseater.dev/nimado";
import { Option } from "effect";

import { TEXT } from "#/entities/ranking/index.ts";
import { NICO_WATCH_URL, VOCADB_SONG_URL, YOUTUBE_WATCH_URL } from "#/shared/config/index.ts";
import { ExternalLink } from "#/shared/ui/index.ts";

import { VideoLinks } from "./video-links.ts";

/** @stability experimental */
export const SongVideos = <Msg>({
  html,
  id,
  song,
}: Readonly<{
  html: Html.H<Msg>;
  id: number;
  song: Option.Option<typeof SongDetail.Type>;
}>): HtmlElement<Msg, "div"> => {
  const links = Option.match(song, {
    onNone: () => [],
    onSome: (detail) => [
      VideoLinks({ html, label: TEXT.nico, base: NICO_WATCH_URL, videos: detail.nico }),
      VideoLinks({ html, label: TEXT.youtube, base: YOUTUBE_WATCH_URL, videos: detail.youtube }),
    ],
  });
  return html.div
    .class("flex flex-col gap-2 text-xs")
    .children(
      ...links,
      ExternalLink({ html, href: `${VOCADB_SONG_URL}${id.toString()}`, text: TEXT.vocadb }),
    );
};
