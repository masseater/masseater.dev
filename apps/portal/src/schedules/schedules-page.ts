import {
  ColumnHeadings,
  RouteLink,
  Table,
  TableBody,
  TableCell,
  TableRow,
} from "@masseater.dev/effect-ui";
import type { ColumnHeading, HtmlElement } from "@masseater.dev/effect-ui";
import { verbatim } from "@masseater.dev/plover";
import type { ScheduleRun, ScheduleView } from "@masseater.dev/portal-protocol";
import { Array as Arr, Option, Schema, pipe } from "effect";
import type { View } from "effect/ui";
import { Html } from "effect/ui/html";

import { messages } from "#/config/index.ts";
import { AppRoute } from "#/routes/index.ts";
import {
  ReadSchedules,
  RunState,
  ThreadLink,
  dayLabelOf,
  minuteOf,
  modelLabelOf,
  timesLabelOf,
} from "#/schedule/index.ts";
import { LoadedList, Section } from "#/ui/index.ts";

const columns = (): readonly ColumnHeading[] => [
  { key: "name", label: messages.text("columnName") },
  { key: "what", label: messages.text("columnWhat") },
  { key: "when", label: messages.text("columnWhen"), className: "w-52" },
  { key: "next", label: messages.text("columnNext"), className: "w-36" },
  { key: "last", label: messages.text("columnLast"), className: "w-56" },
  { key: "model", label: messages.text("columnModel"), className: "w-36" },
];

const Subline = <Msg>(html: Html.H<Msg>, text: string): HtmlElement<Msg, "p"> =>
  html.p.class("text-muted-foreground text-xs break-words").children(text);

const RunSummary = <Msg>({
  html,
  run,
}: Readonly<{ html: Html.H<Msg>; run: ScheduleRun }>): HtmlElement<Msg, "div"> =>
  html.div
    .class("flex flex-wrap items-baseline gap-x-2")
    .children(
      RunState({ html, run }),
      html.span
        .class("text-muted-foreground text-xs tabular-nums")
        .children(minuteOf(run.createdAt)),
      ThreadLink({ html, run }),
    );

const LastRun = <Msg>({
  html,
  run,
}: Readonly<{ html: Html.H<Msg>; run: ScheduleRun | null }>): View.Content<Msg> =>
  pipe(
    Option.fromNullOr(run),
    Option.match({
      onNone: () =>
        html.span.class("text-muted-foreground").children(messages.text("schedulesPageNever")),
      onSome: (found) => RunSummary({ html, run: found }),
    }),
  );

const NameCell = <Msg>({
  html,
  schedule,
}: Readonly<{ html: Html.H<Msg>; schedule: ScheduleView }>): HtmlElement<Msg, "td"> => {
  const route = AppRoute.Schedule({ params: { id: schedule.id } });
  const project = pipe(
    Option.fromNullOr(schedule.project),
    Option.map((name) => Subline(html, name)),
    Option.getOrNull,
  );
  return TableCell(html).children(
    RouteLink({ html, routes: AppRoute, route })
      .class("font-bold underline-offset-3 hover:underline")
      .children(verbatim(schedule.name)),
    project,
  );
};

const nextOf = (schedule: ScheduleView): string =>
  pipe(
    Option.fromNullOr(schedule.nextRun),
    Option.map(minuteOf),
    Option.getOrElse(() => messages.text("schedulesPageStopped")),
  );

const ScheduleRow = <Msg>({
  html,
  schedule,
}: Readonly<{ html: Html.H<Msg>; schedule: ScheduleView }>): HtmlElement<Msg, "tr"> => {
  const when = [
    html.p.class("text-sm").children(dayLabelOf(schedule)),
    Subline(html, timesLabelOf(schedule)),
  ];
  return TableRow(html)
    .key(schedule.id)
    .children(
      NameCell({ html, schedule }),
      TableCell(html).class("whitespace-normal").children(verbatim(schedule.description)),
      TableCell(html).children(...when),
      TableCell(html).class("tabular-nums").children(nextOf(schedule)),
      TableCell(html).children(LastRun({ html, run: schedule.lastRun })),
      TableCell(html).class("font-mono text-xs").children(modelLabelOf(schedule)),
    );
};

const ScheduleRows = <Msg>({
  html,
  schedules,
}: Readonly<{
  html: Html.H<Msg>;
  schedules: readonly ScheduleView[];
}>): HtmlElement<Msg, "tbody"> =>
  TableBody(html).children(
    pipe(
      schedules,
      Arr.map((schedule) => ScheduleRow({ html, schedule })),
    ),
  );

const ScheduleTable = <Msg>({
  html,
  schedules,
}: Readonly<{
  html: Html.H<Msg>;
  schedules: readonly ScheduleView[];
}>): View.Content<Msg> =>
  Arr.match(schedules, {
    onEmpty: () =>
      html.p.class("text-muted-foreground text-sm").children(messages.text("schedulesPageEmpty")),
    onNonEmpty: (some) =>
      Table({
        html,
        label: messages.text("schedulesPageTitle"),
        children: [
          ColumnHeadings({ html, columns: columns() }),
          ScheduleRows({ html, schedules: some }),
        ],
      }),
  });

const scheduleSection = <Msg>(
  html: Html.H<Msg>,
  schedules: readonly ScheduleView[],
): View.Content<Msg> =>
  Section({
    html,
    title: messages.text("schedulesPageTitle"),
    meta: messages.text("itemCount", { count: schedules.length }),
    children: [ScheduleTable({ html, schedules })],
  });

/** @stability experimental */
export const SchedulesPage = Html.component({
  name: "SchedulesPage",
  props: Schema.Struct({ route: AppRoute.subset(["Schedules"]) }),
  model: Schema.Struct({}),
  message: Schema.Never,
  queries: { schedules: { query: ReadSchedules, args: () => ({}) } },
}).make({
  init: () => ({}),
  update: (step) => step.model,
  view: (html) =>
    LoadedList({
      html,
      result: html.queries.schedules,
      onEmpty: () => scheduleSection(html, []),
      onSuccess: (schedules) => scheduleSection(html, schedules),
    }),
});
