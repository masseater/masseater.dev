import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array as Arr, pipe } from "effect";

import type { VideoKind } from "#/entities/video/lib/video-kind.ts";

import { KindBadge } from "./kind-badge.ts";
import { videoHref } from "./video-link.ts";
import { VideoThumbnail } from "./video-thumbnail.ts";

/** @stability experimental */
export type VideoCard = Readonly<{
  id: number;
  title: string;
  kind: VideoKind;
  thumbnailUrl: string | null;
}>;

const caption = <Msg>(
  html: Html.H<Msg>,
  { video, detail }: Readonly<{ video: VideoCard; detail: string }>,
): HtmlElement<Msg, "span"> =>
  html.span
    .class("flex flex-col gap-1")
    .children(
      html.span.class("group-hover:text-primary line-clamp-2 font-bold").children(video.title),
      html.span
        .class("text-muted-foreground flex flex-wrap items-center gap-2 text-xs")
        .children(KindBadge(html, video.kind), detail),
    );

const VideoItem = <Msg>(
  html: Html.H<Msg>,
  { video, detail }: Readonly<{ video: VideoCard; detail: string }>,
): HtmlElement<Msg, "li"> => {
  const thumbnail = VideoThumbnail(html, { src: video.thumbnailUrl, priority: "lazy" });
  const link = html.a
    .class("group flex flex-col gap-2")
    .attr("href", videoHref(video.id))
    .children(thumbnail, caption(html, { video, detail }));
  return html.li.key(video.id.toString()).children(link);
};

/** @stability experimental */
export const VideoList = <Msg, Item extends VideoCard>(
  html: Html.H<Msg>,
  { videos, describe }: Readonly<{ videos: readonly Item[]; describe: (item: Item) => string }>,
): HtmlElement<Msg, "ul"> =>
  html.ul
    .class("grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-4")
    .attr("role", "list")
    .children(
      pipe(
        videos,
        Arr.map((video) => VideoItem(html, { video, detail: describe(video) })),
      ),
    );
