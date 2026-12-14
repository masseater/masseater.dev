import type { HtmlElement } from "@masseater.dev/effect-ui";
import { verbatim } from "@masseater.dev/plover";
import type { LocalizedText } from "@masseater.dev/plover";
import { buttonVariants } from "@r_masseater/react-ui/button-variants";
import { Option, pipe } from "effect";
import type { Html } from "effect/ui/html";

import type { VideoDetail } from "#/catalog-views/index.ts";
import { formatDate } from "#/date.ts";
import { Facts, Note, messages } from "#/ui/index.ts";
import { KindBadge, embedUrl, watchUrl } from "#/video/index.ts";

import { VideoPlayer } from "./video-player.ts";

const watchLink = <Msg>(html: Html.H<Msg>, video: VideoDetail): readonly HtmlElement<Msg, "a">[] =>
  pipe(
    watchUrl({ target: video, start: Option.none() }),
    Option.filter(() => Option.isNone(embedUrl(video))),
    Option.map((href) =>
      html.a
        .class(buttonVariants({}), "rounded-full font-bold")
        .attrs({ href, target: "_blank", rel: "noreferrer" })
        .children(messages.text("openVideo")),
    ),
    Option.toArray,
  );

const dataOf = (value: string | null): Option.Option<LocalizedText> =>
  Option.map(Option.fromNullOr(value), (shown) => verbatim(shown));

const summary = <Msg>(html: Html.H<Msg>, video: VideoDetail): HtmlElement<Msg, "div"> =>
  html.div
    .class("flex flex-col items-start gap-3 lg:col-span-2")
    .children(
      KindBadge(html, video.kind),
      html.h1
        .class("font-display text-2xl leading-snug sm:text-3xl")
        .attr("translate", "no")
        .children(verbatim(video.title)),
      Facts(html, [dataOf(video.uploader), formatDate(video.publishedAt), dataOf(video.videoId)]),
      watchLink(html, video),
      Note(html, video.comment),
    );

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
