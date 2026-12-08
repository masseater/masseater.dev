import type { HtmlElement } from "@masseater.dev/effect-ui";
import { buttonVariants } from "@r_masseater/react-ui/button-variants";
import { Option, pipe } from "effect";
import type { Html } from "effect/ui/html";

import type { VideoDetail } from "#/shared/catalog-views/index.ts";
import { formatDate } from "#/shared/lib/date.ts";
import { Facts, Note } from "#/shared/ui/index.ts";
import { KindBadge, embedUrl, watchUrl } from "#/shared/video/index.ts";

import { VideoPlayer } from "./video-player.ts";

/** @hime5 med-db.video-header.open */
const OPEN = "元動画を開く ↗";

const watchLink = <Msg>(html: Html.H<Msg>, video: VideoDetail): readonly HtmlElement<Msg, "a">[] =>
  pipe(
    watchUrl({ target: video, start: Option.none() }),
    Option.filter(() => Option.isNone(embedUrl(video))),
    Option.map((href) =>
      html.a
        .class(buttonVariants({}), "rounded-full font-bold")
        .attrs({ href, target: "_blank", rel: "noreferrer" })
        .children(OPEN),
    ),
    Option.toArray,
  );

const summary = <Msg>(html: Html.H<Msg>, video: VideoDetail): HtmlElement<Msg, "div"> => {
  const published = Option.getOrNull(formatDate(video.publishedAt));
  return html.div
    .class("flex flex-col items-start gap-3 lg:col-span-2")
    .children(
      KindBadge(html, video.kind),
      html.h1.class("font-display text-2xl leading-snug sm:text-3xl").children(video.title),
      Facts(html, [video.uploader, published, video.videoId]),
      watchLink(html, video),
      Note(html, video.comment),
    );
};

/** @stability experimental */
export const VideoHeader = <Msg>(
  html: Html.H<Msg>,
  { video, playing, play }: Readonly<{ video: VideoDetail; playing: boolean; play: Msg }>,
): HtmlElement<Msg, "header"> => {
  const player = html.div
    .class("lg:col-span-3")
    .children(VideoPlayer(html, { video, playing, play }));
  return html.header.class("grid gap-6 lg:grid-cols-5").children(player, summary(html, video));
};
