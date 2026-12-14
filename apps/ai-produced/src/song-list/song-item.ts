import { verbatim } from "@masseater.dev/plover";
import { Heading, Image, Link, Stack, Text } from "@masseater.dev/plover/ui";
import type { HtmlElement, ImagePriority } from "@masseater.dev/plover/ui";
import type { Html } from "effect/ui/html";

import { BASE_PATH } from "#/config/index.ts";
import { THUMBNAIL, summaryOf } from "#/song/index.ts";
import type { Song } from "#/song/index.ts";

/** @stability experimental */
export const SongItem = <Msg>({
  html,
  priority,
  song,
}: Readonly<{ html: Html.H<Msg>; priority: ImagePriority; song: Song }>): HtmlElement<
  Msg,
  "li"
> => {
  const thumbnail = Image(html, {
    src: song.thumbnail,
    alt: verbatim(""),
    width: THUMBNAIL.width,
    height: THUMBNAIL.height,
    priority,
  });
  const title = Heading(html, { level: 2, size: "md" }).children(verbatim(song.title));
  const summary = Text(html.span, { size: "sm", quiet: true }).children(summaryOf(song));
  const card = Stack(html.span, { gap: "sm" }).children(thumbnail, title, summary);
  return html.li.children(
    Link(html, { href: `${BASE_PATH}/${song.slug}`, quiet: true }).children(card),
  );
};
