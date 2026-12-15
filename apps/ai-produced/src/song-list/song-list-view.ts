import { verbatim } from "@masseater.dev/plover";
import { Cluster, Heading, Link, List, Page, Text } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Array as Arr, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { site } from "#/config/index.ts";
import { imagePriority } from "#/image-priority.ts";
import { songs } from "#/song/index.ts";

import { SongItem } from "./song-item.ts";

/** @stability experimental */
export const SongListView = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "main"> => {
  const home = Link(html, { href: site.homeUrl, quiet: true });
  const header = Cluster(html.header, { justify: "between", align: "baseline" }).children(
    Heading(html, { level: 1 }).children(verbatim(site.name)),
    Text(home, { size: "sm", quiet: true }).children(verbatim(site.homeLabel)),
  );
  const items = pipe(
    songs,
    Arr.map((song, index) => SongItem({ html, priority: imagePriority(index), song })),
  );
  return Page(html.main, { width: "xl", gap: "xl" }).children(
    header,
    List(html.ul, { gap: "xl" }).children(items),
  );
};
