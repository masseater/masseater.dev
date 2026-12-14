import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Option } from "effect";
import type { Html } from "effect/ui/html";

import { messages } from "#/messages.ts";
import { VideoThumbnail, embedUrl } from "#/video/index.ts";

/** @hime5 med-db.video-player.autoplay */
const AUTOPLAY = "autoplay=1";

/**
 * @hime5 med-db.video-player.playable
 * @stability experimental
 */
export type Playable = Readonly<{
  title: string;
  videoId: string | null;
  url: string;
  thumbnailUrl: string | null;
}>;

const facade = <Msg>(
  html: Html.H<Msg>,
  { video, play }: Readonly<{ video: Playable; play: Msg }>,
): HtmlElement<Msg, "button"> =>
  html.button
    .class("group relative block w-full cursor-pointer rounded-lg")
    .attrs({ type: "button", "aria-label": messages.text("playVideo", { title: video.title }) })
    .on("click", play)
    .children(
      VideoThumbnail(html, { src: video.thumbnailUrl, priority: "lcp" }),
      html.span
        .class(
          "bg-primary text-primary-foreground absolute top-1/2 start-1/2 flex size-16 -translate-x-1/2 rtl:translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-2xl shadow-lg transition-transform group-hover:scale-110",
        )
        .attr("aria-hidden", "true")
        .children("▶"),
    );

const player = <Msg>(
  html: Html.H<Msg>,
  { video, src }: Readonly<{ video: Playable; src: string }>,
): HtmlElement<Msg, "iframe"> =>
  html.iframe.class("bg-screen aspect-video w-full rounded-lg").attrs({
    src: `${src}?${AUTOPLAY}`,
    title: messages.text("videoPlayer", { title: video.title }),
    allow: "autoplay; fullscreen; picture-in-picture; focus-without-user-activation 'none'",
    sandbox: "allow-scripts allow-popups allow-presentation",
  });

/** @stability experimental */
export const VideoPlayer = <Msg>(
  html: Html.H<Msg>,
  { video, playing, play }: Readonly<{ video: Playable; playing: boolean; play: Msg }>,
): HtmlElement<Msg, "button"> | HtmlElement<Msg, "iframe"> | HtmlElement<Msg, "span"> =>
  Option.match(embedUrl(video), {
    onNone: (): HtmlElement<Msg, "span"> =>
      VideoThumbnail(html, { src: video.thumbnailUrl, priority: "lcp" }),
    onSome: (src): HtmlElement<Msg, "button"> | HtmlElement<Msg, "iframe"> =>
      Option.match(
        Option.liftPredicate(src, () => playing),
        {
          onNone: () => facade(html, { video, play }),
          onSome: (found) => player(html, { video, src: found }),
        },
      ),
  });
