import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { Video } from "@masseater.dev/nimado";
import { Array as Arr, pipe } from "effect";

import { views } from "#/entities/ranking/index.ts";
import { ExternalLink } from "#/shared/ui/index.ts";

const videoItem = <Msg>({
  html,
  label,
  base,
  video,
}: Readonly<{
  html: Html.H<Msg>;
  label: string;
  base: string;
  video: typeof Video.Type;
}>): HtmlElement<Msg, "li"> =>
  html.li
    .key(video.id)
    .class("flex gap-2")
    .children(
      ExternalLink({ html, href: `${base}${video.id}`, text: `${label} ${video.id}` }),
      html.span.class("text-muted-foreground tabular-nums").children(views(video.views)),
    );

/** @stability experimental */
export const VideoLinks = <Msg>({
  html,
  label,
  base,
  videos,
}: Readonly<{
  html: Html.H<Msg>;
  label: string;
  base: string;
  videos: readonly (typeof Video.Type)[];
}>): HtmlElement<Msg, "ul"> =>
  html.ul
    .class("flex flex-col gap-1")
    .attr("role", "list")
    .children(
      pipe(
        videos,
        Arr.map((video) => videoItem({ html, label, base, video })),
      ),
    );
