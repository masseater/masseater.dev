import type { View } from "@effect/ui";
import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array as Arr, pipe } from "effect";

import { entryPath } from "#/entities/entry/model/entry.ts";
import type { Entry } from "#/entities/entry/model/entry.ts";

import { EntryEmpty } from "./entry-empty.ts";

const EntryFeedRow = <Msg>({
  html,
  entry,
}: Readonly<{ html: Html.H<Msg>; entry: Entry }>): HtmlElement<Msg, "li"> =>
  html.li
    .key(entry.slug)
    .class("border-foreground/10 flex gap-5 border-t py-4")
    .children(
      html.time
        .class("text-foreground/50 font-display w-24 shrink-0 pt-1 text-xs tracking-widest")
        .attr("datetime", entry.date)
        .children(entry.date),
      html.a
        .class("flex min-w-0 flex-col gap-1")
        .attr("href", entryPath(entry))
        .children(
          html.span.class("font-display text-lg leading-snug font-light").children(entry.title),
          html.span.class("text-foreground/60 line-clamp-1 text-sm").children(entry.description),
        ),
    );

/** @stability experimental */
export const EntryFeed = <Msg>({
  html,
  entries,
}: Readonly<{ html: Html.H<Msg>; entries: readonly Entry[] }>): View.Content<Msg> => {
  if (!Arr.isReadonlyArrayNonEmpty(entries)) {
    return EntryEmpty(html);
  }
  return html.ul.attr("role", "list").children(
    pipe(
      entries,
      Arr.map((entry) => EntryFeedRow({ html, entry })),
    ),
  );
};
