import { verbatim } from "@masseater.dev/plover";
import type { LocalizedText } from "@masseater.dev/plover";
import { ButtonLink, Heading, Split, Stack } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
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
      ButtonLink(html, { href })
        .attrs({ target: "_blank", rel: "noreferrer" })
        .children(messages.text("openVideo")),
    ),
    Option.toArray,
  );

const dataOf = (value: string | null): Option.Option<LocalizedText> =>
  Option.map(Option.fromNullOr(value), (shown) => verbatim(shown));

const summary = <Msg>(html: Html.H<Msg>, video: VideoDetail): HtmlElement<Msg, "div"> =>
  Stack(html.div, { gap: "sm", align: "start" }).children(
    KindBadge(html, video.kind),
    Heading(html, { level: 1, size: "lg" }).attr("translate", "no").children(verbatim(video.title)),
    Facts(html, [dataOf(video.uploader), formatDate(video.publishedAt), dataOf(video.videoId)]),
    watchLink(html, video),
    Note(html, video.comment),
  );

/** @stability experimental */
export const VideoHeader = <Msg>(
  html: Html.H<Msg>,
  { video, playing, play }: Readonly<{ video: VideoDetail; playing: boolean; play: Msg }>,
): HtmlElement<Msg, "header"> => {
  const player = html.div.children(VideoPlayer(html, { video, playing, play }));
  return Split(html.header, { side: "end", width: "xl", gap: "lg" }).children(
    player,
    summary(html, video),
  );
};
