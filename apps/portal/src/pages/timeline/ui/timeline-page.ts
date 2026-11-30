import { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array as Arr, Option, Schema, String as Str, pipe } from "effect";

import { ReadTimeline } from "#/entities/watashi/index.ts";
import type { TimelineEntry } from "#/entities/watashi/index.ts";
import { AppRoute } from "#/shared/routes/index.ts";
import { Loaded, Row, RowList, Section, TagList } from "#/shared/ui/index.ts";

const LABEL = "年表";

const Note = <Msg>({
  html,
  note,
}: Readonly<{ html: Html.H<Msg>; note: string }>): HtmlElement<Msg, "p"> | null =>
  pipe(
    Option.liftPredicate(note, Str.isNonEmpty),
    Option.map((text) => html.p.class("text-muted-foreground text-sm break-words").children(text)),
    Option.getOrNull,
  );

const EntryRow = <Msg>({
  html,
  entry,
}: Readonly<{ html: Html.H<Msg>; entry: TimelineEntry }>): HtmlElement<Msg, "li"> =>
  Row({
    html,
    lead: entry.when,
    children: [
      html.p.class("text-std-17B-170 break-words").children(entry.title),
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
export const TimelinePage = Html.component({
  name: "TimelinePage",
  props: Schema.Struct({ route: AppRoute.subset(["Timeline"]) }),
  model: Schema.Struct({}),
  message: Schema.Never,
  queries: { timeline: { query: ReadTimeline, args: () => ({}) } },
}).make({
  init: () => ({}),
  update: (step) => step.model,
  view: (html) =>
    Section({
      html,
      title: LABEL,
      children: [
        Loaded({
          html,
          result: html.queries.timeline,
          onSuccess: (entries) =>
            RowList({ html, label: LABEL }).children(rowsOf({ html, entries })),
        }),
      ],
    }),
});
