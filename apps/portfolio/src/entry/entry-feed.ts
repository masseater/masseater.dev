import { verbatim } from "@masseater.dev/plover";
import { Cluster, Link, List, Stack, Text } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Array as Arr, pipe } from "effect";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

import { entryPath } from "#/entry/entry.ts";
import type { Entry } from "#/entry/entry.ts";

import { EntryEmpty } from "./entry-empty.ts";

/** @hime5 portfolio.entry-feed.description-lines */
const DESCRIPTION_LINES = 1;

const EntryFeedRow = <Msg>({
  html,
  entry,
}: Readonly<{ html: Html.H<Msg>; entry: Entry }>): HtmlElement<Msg, "li"> => {
  const title = Text(html.span, { size: "lg", display: true }).children(verbatim(entry.title));
  const description = Text(html.span, {
    size: "sm",
    quiet: true,
    lines: DESCRIPTION_LINES,
  }).children(verbatim(entry.description));
  const link = Link(html, { href: entryPath(entry), quiet: true });
  return Cluster(html.li.key(entry.slug), {
    gap: "lg",
    align: "start",
    nowrap: true,
    padding: "sm",
  }).children(
    Text(html.time, { size: "xs", quiet: true, caps: true, numeric: true })
      .attr("datetime", entry.date)
      .children(entry.date),
    Stack(link, { gap: "xs" }).children(title, description),
  );
};

/** @stability experimental */
export const EntryFeed = <Msg>({
  html,
  entries,
}: Readonly<{ html: Html.H<Msg>; entries: readonly Entry[] }>): View.Content<Msg> => {
  if (!Arr.isReadonlyArrayNonEmpty(entries)) {
    return EntryEmpty(html);
  }
  return List(html.ul, { divided: true }).children(
    pipe(
      entries,
      Arr.map((entry) => EntryFeedRow({ html, entry })),
    ),
  );
};
