import { verbatim } from "@masseater.dev/plover";
import { Text } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Array as Arr, Option, String as Str, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { messages } from "#/config/index.ts";
import { AppRoute } from "#/routes/index.ts";
import { Row, TagList, rowsPage } from "#/ui/index.ts";
import { ReadTimeline } from "#/watashi/index.ts";
import type { TimelineEntry } from "#/watashi/index.ts";

const Note = <Msg>({
  html,
  note,
}: Readonly<{ html: Html.H<Msg>; note: string }>): HtmlElement<Msg, "p"> | null =>
  pipe(
    Option.liftPredicate(note, Str.isNonEmpty),
    Option.map((text) => Text(html.p, { size: "sm", quiet: true }).children(verbatim(text))),
    Option.getOrNull,
  );

const EntryRow = <Msg>({
  html,
  entry,
}: Readonly<{ html: Html.H<Msg>; entry: TimelineEntry }>): HtmlElement<Msg, "li"> =>
  Row({
    html,
    lead: verbatim(entry.when),
    children: [
      Text(html.p, { bold: true }).children(verbatim(entry.title)),
      Note({ html, note: entry.note }),
      TagList({ html, tags: entry.labels }),
    ],
  }).key(entry.key);

const rowsOf = <Msg>({
  html,
  entries,
}: Readonly<{
  html: Html.H<Msg>;
  entries: readonly TimelineEntry[];
}>): readonly HtmlElement<Msg, "li">[] =>
  pipe(
    entries,
    Arr.map((entry) => EntryRow({ html, entry })),
  );

/** @stability experimental */
export const TimelinePage = rowsPage({
  name: "TimelinePage",
  route: AppRoute.subset(["Timeline"]),
  title: () => messages.text("navTimeline"),
  query: ReadTimeline,
  rows: (html, entries) => rowsOf({ html, entries }),
});
