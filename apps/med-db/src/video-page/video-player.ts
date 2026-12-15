import { Badge, Button, Frame, Overlay, Tone } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Option } from "effect";
import type { Html } from "effect/ui/html";

import { messages } from "#/messages.ts";
import { ThumbnailImage, VideoThumbnail, embedUrl } from "#/video/index.ts";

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
  Frame(Button(html, { onPress: play }), { ratio: "video" })
    .attr("aria-label", messages.text("playVideo", { title: video.title }))
    .children(
      ...ThumbnailImage(html, { src: video.thumbnailUrl, priority: "high" }),
      Overlay(html.span, { at: "fill" })
        .attr("aria-hidden", "true")
        .children(Badge(html.span, { tone: Tone.primary }).children("▶")),
    );

const player = <Msg>(
  html: Html.H<Msg>,
  { video, src }: Readonly<{ video: Playable; src: string }>,
): HtmlElement<Msg, "iframe"> =>
  Frame(html.iframe, { ratio: "video" }).attrs({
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
      VideoThumbnail(html, { src: video.thumbnailUrl, priority: "high" }),
    onSome: (src): HtmlElement<Msg, "button"> | HtmlElement<Msg, "iframe"> =>
      Option.match(
        Option.liftPredicate(src, () => playing),
        {
          onNone: () => facade(html, { video, play }),
          onSome: (found) => player(html, { video, src: found }),
        },
      ),
  });
