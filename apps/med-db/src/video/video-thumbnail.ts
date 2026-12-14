import { verbatim } from "@masseater.dev/plover";
import { Frame, Image, Text } from "@masseater.dev/plover/ui";
import type { HtmlElement, ImagePriority, VoidHtmlElement } from "@masseater.dev/plover/ui";
import { Option, pipe } from "effect";
import type { Html } from "effect/ui/html";

/** @hime5 med-db.video-thumbnail.play-mark */
const PLAY_MARK = "▶";

/** @hime5 med-db.video-thumbnail.size */
const SIZE = { width: 320, height: 180 } as const;

/** @stability experimental */
export const ThumbnailImage = <Msg>(
  html: Html.H<Msg>,
  { src, priority }: Readonly<{ src: string | null; priority: ImagePriority }>,
): readonly VoidHtmlElement<Msg, "img">[] =>
  pipe(
    Option.fromNullOr(src),
    Option.map((url) =>
      Image(html, { src: url, alt: verbatim(""), ...SIZE, priority }).attr(
        "referrerpolicy",
        "no-referrer",
      ),
    ),
    Option.toArray,
  );

/** @stability experimental */
export const VideoThumbnail = <Msg>(
  html: Html.H<Msg>,
  options: Readonly<{ src: string | null; priority: ImagePriority }>,
): HtmlElement<Msg, "span"> =>
  Text(Frame(html.span, { ratio: "video" }), { quiet: true, size: "lg" }).children(
    html.span.attr("aria-hidden", "true").children(PLAY_MARK),
    ...ThumbnailImage(html, options),
  );
