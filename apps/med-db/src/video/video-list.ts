import { verbatim } from "@masseater.dev/plover";
import type { LocalizedText } from "@masseater.dev/plover";
import { Cluster, Grid, Link, Rail, Stack, Text } from "@masseater.dev/plover/ui";
import type { HtmlElement, ImagePriority } from "@masseater.dev/plover/ui";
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
  Stack(html.span, { gap: "xs" }).children(
    Text(html.span, { bold: true, lines: 2 }).children(verbatim(video.title)),
    Text(Cluster(html.span, { gap: "sm" }), { quiet: true, size: "xs" }).children(
      KindBadge(html, video.kind),
      detail,
    ),
  );

/** @hime5 med-db.video-list.first */
const FIRST = 0;

const priorityAt = (index: number): ImagePriority => {
  if (index === FIRST) {
    return "high";
  }
  return "lazy";
};

const VideoItem = <Msg>(
  html: Html.H<Msg>,
  {
    video,
    detail,
    priority,
  }: Readonly<{ video: VideoCard; detail: LocalizedText; priority: ImagePriority }>,
): HtmlElement<Msg, "li"> => {
  const thumbnail = VideoThumbnail(html, { src: video.thumbnailUrl, priority });
  const link = Link(html, { href: videoHref(video.id), quiet: true }).children(
    Stack(html.span, { gap: "sm" }).children(thumbnail, caption(html, { video, detail })),
  );
  return html.li.key(video.id.toString()).children(link);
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
    Arr.map((video, index) =>
      VideoItem(html, { video, detail: describe(video), priority: priorityAt(index) }),
    ),
  );

/** @stability experimental */
export const VideoRow = <Msg, Item extends VideoCard>(
  html: Html.H<Msg>,
  options: ListOptions<Item>,
): HtmlElement<Msg, "ul"> =>
  Rail(html.ul, { item: "md" }).attr("role", "list").children(itemsOf(html, options));

/** @stability experimental */
export const VideoList = <Msg, Item extends VideoCard>(
  html: Html.H<Msg>,
  options: ListOptions<Item>,
): HtmlElement<Msg, "ul"> =>
  Grid(html.ul, { min: "sm", gap: "lg" }).attr("role", "list").children(itemsOf(html, options));
