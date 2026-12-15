import { verbatim } from "@masseater.dev/plover";
import { Frame, Icon, Image, Link, Overlay, Text, VisuallyHidden } from "@masseater.dev/plover/ui";
import type { HtmlElement, ImagePriority } from "@masseater.dev/plover/ui";
import type { Html } from "effect/ui/html";
import { Play } from "lucide";

import { messages } from "#/messages.ts";

const watchUrl = (id: string): string =>
  `https://www.youtube.com/watch?v=${encodeURIComponent(id)}`;

/** @hime5 portfolio.youtube-link.thumbnail */
const THUMBNAIL = { width: 480, height: 360 } as const;

const thumbnailUrl = (id: string): string =>
  `https://i.ytimg.com/vi/${encodeURIComponent(id)}/hqdefault.jpg`;

/** @stability experimental */
export const YouTubeLink = <Msg>({
  html,
  id,
  title,
  priority,
}: Readonly<{
  html: Html.H<Msg>;
  id: string;
  title: string;
  priority: ImagePriority;
}>): HtmlElement<Msg, "a"> => {
  const caption = Text(Overlay(html.span, { at: "top", scrim: true }), { size: "sm" }).children(
    verbatim(title),
    VisuallyHidden(html.span).children(messages.text("newTabHint")),
  );
  const play = Overlay(html.span, { at: "fill" }).children(Icon(html, { node: Play }));
  return Frame(Link(html, { href: watchUrl(id), external: true }), { ratio: "video" }).children(
    Image(html, {
      src: thumbnailUrl(id),
      alt: verbatim(""),
      priority,
      ...THUMBNAIL,
    }),
    caption,
    play,
  );
};
