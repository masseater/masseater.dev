import type { HtmlElement } from "@masseater.dev/effect-ui";
import { verbatim } from "@masseater.dev/plover";
import type { Html } from "effect/ui/html";

import { BASE_PATH } from "#/config/index.ts";
import type { ImagePriority } from "#/image-priority.ts";
import { THUMBNAIL, summaryOf } from "#/song/index.ts";
import type { Song } from "#/song/index.ts";

/** @hime5 ai-produced.song-item.title-class */
const TITLE_CLASS =
  "font-display group-hover:text-foreground/70 text-xl font-light transition-colors";

/** @stability experimental */
export const SongItem = <Msg>({
  html,
  priority,
  song,
}: Readonly<{ html: Html.H<Msg>; priority: ImagePriority; song: Song }>): HtmlElement<
  Msg,
  "li"
> => {
  const thumbnail = html.img.class("h-auto w-full").attrs({
    ...priority,
    alt: "",
    decoding: "async",
    height: String(THUMBNAIL.height),
    width: String(THUMBNAIL.width),
    src: song.thumbnail,
  });
  const title = html.span.class(TITLE_CLASS).children(verbatim(song.title));
  const summary = html.span.class("text-foreground/70 text-sm").children(summaryOf(song));
  const link = html.a
    .class("group flex flex-wrap items-baseline gap-x-4 gap-y-3")
    .attrs({ href: `${BASE_PATH}/${song.slug}` })
    .children(thumbnail, title, summary);
  return html.li.children(link);
};
