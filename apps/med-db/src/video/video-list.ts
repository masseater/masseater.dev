import type { HtmlElement } from "@masseater.dev/effect-ui";
import { verbatim } from "@masseater.dev/plover";
import type { LocalizedText } from "@masseater.dev/plover";
import { Array as Arr, pipe } from "effect";
import type { Html } from "effect/ui/html";

import type { VideoKind } from "#/video/video-kind.ts";

import { KindBadge } from "./kind-badge.ts";
import { videoHref } from "./video-link.ts";
import { VideoThumbnail } from "./video-thumbnail.ts";

/**
 * @hime5 med-db.video-list.video-card
 * @stability experimental
 */
export type VideoCard = Readonly<{
  id: number;
  title: string;
  kind: VideoKind;
  thumbnailUrl: string | null;
}>;

const caption = <Msg>(
  html: Html.H<Msg>,
  { video, detail }: Readonly<{ video: VideoCard; detail: LocalizedText }>,
): HtmlElement<Msg, "span"> =>
  html.span
    .class("flex flex-col gap-1")
    .children(
      html.span
        .class("group-hover:text-primary line-clamp-2 font-bold")
        .children(verbatim(video.title)),
      html.span
        .class("text-muted-foreground flex flex-wrap items-center gap-2 text-xs")
        .children(KindBadge(html, video.kind), detail),
    );

const VideoItem = <Msg>(
  html: Html.H<Msg>,
  { video, detail }: Readonly<{ video: VideoCard; detail: LocalizedText }>,
): HtmlElement<Msg, "li"> => {
  const thumbnail = VideoThumbnail(html, { src: video.thumbnailUrl, priority: "lazy" });
  const link = html.a
    .class("group flex flex-col gap-2")
    .attr("href", videoHref(video.id))
    .children(thumbnail, caption(html, { video, detail }));
  return html.li.key(video.id.toString()).class("snap-start").children(link);
};

/** @stability experimental */
export type ListOptions<Item> = Readonly<{
  videos: readonly Item[];
  describe: (item: Item) => LocalizedText;
}>;

const itemsOf = <Msg, Item extends VideoCard>(
  html: Html.H<Msg>,
  { videos, describe }: ListOptions<Item>,
): readonly HtmlElement<Msg, "li">[] =>
  pipe(
    videos,
    Arr.map((video) => VideoItem(html, { video, detail: describe(video) })),
  );

/** @stability experimental */
export const VideoRow = <Msg, Item extends VideoCard>(
  html: Html.H<Msg>,
  options: ListOptions<Item>,
): HtmlElement<Msg, "ul"> =>
  html.ul
    .class(
      "-mx-4 grid snap-x snap-mandatory auto-cols-[10rem] grid-flow-col gap-4 overflow-x-auto scroll-px-4 px-4 pb-2 sm:auto-cols-[13rem]",
    )
    .attr("role", "list")
    .children(itemsOf(html, options));

/** @stability experimental */
export const VideoList = <Msg, Item extends VideoCard>(
  html: Html.H<Msg>,
  options: ListOptions<Item>,
): HtmlElement<Msg, "ul"> =>
  html.ul
    .class("grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-4")
    .attr("role", "list")
    .children(itemsOf(html, options));
