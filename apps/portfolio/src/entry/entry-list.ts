import type { HtmlElement } from "@masseater.dev/effect-ui";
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
  const title = html.span
    .class("vt-entry font-display self-start text-xl leading-snug font-light text-balance")
    .style({ viewTransitionName: entryTitleTransition(entry) })
    .children(shownTitle(entry));
  const description = html.span
    .class("text-foreground/70 line-clamp-4 flex-1 text-sm leading-relaxed")
    .children(shownDescription(entry));
  const marks = html.span
    .class("flex shrink-0 items-center gap-4")
    .children(EntryStars({ html, count: stars }), Arrow({ html, variant: "tile" }));
  const footer = html.span
    .class("flex items-end justify-between gap-4")
    .children(EntryMeta({ html, entry }), marks);
  const link = html.a
    .class("group flex w-full min-w-0 flex-col gap-4 pt-6 pb-10")
    .attr("href", entryPath(entry))
    .children(title, description, footer);
  return html.li
    .key(entryPath(entry))
    .class("border-foreground/10 flex min-w-0 border-t")
    .children(link);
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
  return html.ul
    .class("grid gap-x-8 sm:grid-cols-2 md:grid-cols-3")
    .attr("role", "list")
    .children(
      pipe(
        entries,
        Arr.map((entry) => EntryListItem({ html, entry, stars: toStars(entry) })),
      ),
    );
};
