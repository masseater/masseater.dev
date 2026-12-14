import { Cluster, Grid, Link, Morph, Stack, Text } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Array as Arr, Option, Record as Rec, pipe } from "effect";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

import { entryPath, shownDescription, shownTitle } from "#/entry/entry.ts";
import type { Entry } from "#/entry/entry.ts";
import { Arrow } from "#/ui/index.ts";

import { EntryEmpty } from "./entry-empty.ts";
import { EntryMeta } from "./entry-meta.ts";
import { EntryStars } from "./entry-stars.ts";
import { entryTitleTransition } from "./entry-transition.ts";

/**
 * @hime5 portfolio.entry.entry-list.star-counts
 * @stability experimental
 */
export type StarCounts = Option.Option<Rec.ReadonlyRecord<string, number>>;

/** @hime5 portfolio.entry-list.no-stars */
const NO_STARS = 0;

/** @hime5 portfolio.entry-list.description-lines */
const DESCRIPTION_LINES = 3;

const starsOf =
  (counts: StarCounts) =>
  (entry: Entry): Option.Option<number> =>
    pipe(
      counts,
      Option.map((record) => Option.getOrElse(Rec.get(record, entry.slug), () => NO_STARS)),
    );

const EntryListItem = <Msg>({
  html,
  entry,
  stars,
}: Readonly<{
  html: Html.H<Msg>;
  entry: Entry;
  stars: Option.Option<number>;
}>): HtmlElement<Msg, "li"> => {
  const title = Morph(
    Text(html.span, { size: "xl", display: true }),
    entryTitleTransition(entry),
    "text",
  ).children(shownTitle(entry));
  const description = Text(html.span, {
    size: "sm",
    quiet: true,
    lines: DESCRIPTION_LINES,
  }).children(shownDescription(entry));
  const marks = Cluster(html.span, { gap: "md", nowrap: true }).children(
    EntryStars({ html, count: stars }),
    Arrow({ html, variant: "tile" }),
  );
  const footer = Cluster(html.span, { justify: "between", align: "end", gap: "md" }).children(
    EntryMeta({ html, entry }),
    marks,
  );
  return Stack(html.li.key(entryPath(entry)), { padding: "md" }).children(
    Stack(Link(html, { href: entryPath(entry), quiet: true }), { gap: "md" }).children(
      title,
      description,
      footer,
    ),
  );
};

/** @stability experimental */
export const EntryList = <Msg>({
  html,
  entries,
  starCounts,
}: Readonly<{
  html: Html.H<Msg>;
  entries: readonly Entry[];
  starCounts: StarCounts;
}>): View.Content<Msg> => {
  if (!Arr.isReadonlyArrayNonEmpty(entries)) {
    return EntryEmpty(html);
  }
  const toStars = starsOf(starCounts);
  return Grid(html.ul, { min: "md", gap: "lg", ruled: true }).children(
    pipe(
      entries,
      Arr.map((entry) => EntryListItem({ html, entry, stars: toStars(entry) })),
    ),
  );
};
