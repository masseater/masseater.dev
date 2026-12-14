import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { SongDetail } from "@masseater.dev/nimado";
import { verbatim } from "@masseater.dev/plover";
import { Option } from "effect";
import type { Html } from "effect/ui/html";

import { NICO_WATCH_URL, VOCADB_SONG_URL, YOUTUBE_WATCH_URL } from "#/config/index.ts";
import { messages } from "#/messages.ts";
import { TEXT } from "#/ranking/index.ts";
import { ExternalLink } from "#/ui/index.ts";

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
      VideoLinks({ html, label: messages.text("nico"), base: NICO_WATCH_URL, videos: detail.nico }),
      VideoLinks({
        html,
        label: verbatim(TEXT.youtube),
        base: YOUTUBE_WATCH_URL,
        videos: detail.youtube,
      }),
    ],
  });
  return html.div.class("flex flex-col gap-2 text-xs").children(
    ...links,
    ExternalLink({
      html,
      href: `${VOCADB_SONG_URL}${id.toString()}`,
      text: verbatim(TEXT.vocadb),
    }),
  );
};
