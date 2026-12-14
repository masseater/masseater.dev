import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { Video } from "@masseater.dev/nimado";
import type { LocalizedText } from "@masseater.dev/plover";
import { Array as Arr, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { messages } from "#/messages.ts";
import { views } from "#/ranking/index.ts";
import { ExternalLink } from "#/ui/index.ts";

const videoItem = <Msg>({
  html,
  label,
  base,
  video,
}: Readonly<{
  html: Html.H<Msg>;
  label: LocalizedText;
  base: string;
  video: typeof Video.Type;
}>): HtmlElement<Msg, "li"> =>
  html.li
    .key(video.id)
    .class("flex gap-2")
    .children(
      ExternalLink({
        html,
        href: `${base}${video.id}`,
        text: messages.text("videoLink", { site: label, id: video.id }),
      }),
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
  label: LocalizedText;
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
