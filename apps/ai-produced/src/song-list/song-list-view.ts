import type { HtmlElement } from "@masseater.dev/effect-ui";
import { verbatim } from "@masseater.dev/plover";
import { Array as Arr, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { site } from "#/config/index.ts";
import { imagePriority } from "#/image-priority.ts";
import { songs } from "#/song/index.ts";

import { SongItem } from "./song-item.ts";

/** @hime5 ai-produced.song-list-view.home-class */
const HOME_CLASS =
  "text-foreground/70 hover:text-foreground text-sm underline-offset-4 hover:underline";

/** @stability experimental */
export const SongListView = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "main"> => {
  const items = pipe(
    songs,
    Arr.map((song, index) => SongItem({ html, priority: imagePriority(index), song })),
  );
  const home = html.a
    .class(HOME_CLASS)
    .attrs({ href: site.homeUrl })
    .children(verbatim(site.homeLabel));
  const header = html.header
    .class("flex items-baseline justify-between gap-4")
    .children(html.h1.class("font-display text-3xl").children(verbatim(site.name)), home);
  const list = html.ul
    .class("flex flex-col gap-12")
    .attrs({ role: "list" })
    .children(...items);
  return html.main
    .class("mx-auto flex w-full max-w-400 flex-col gap-10 px-4 py-8")
    .children(header, list);
};
