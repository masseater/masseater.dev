import type { ScheduleDetailSchema, ScheduleViewSchema } from "@masseater.dev/portal-protocol";
import { shown, together, verbatim } from "@r_masseater/plover";
import {
  Cluster,
  ColumnHeadings,
  Link,
  Table,
  TableBody,
  TableCell,
  TableRow,
  Text,
} from "@r_masseater/plover/ui";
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
import { Section } from "#/ui/index.ts";

type LocalizedText = ReturnType<typeof verbatim>;

type ColumnHeading = Parameters<typeof ColumnHeadings>[1][number];

type ScheduleRun = (typeof ScheduleDetailSchema.Type)["runs"][number];
type ScheduleView = typeof ScheduleViewSchema.Type;

const columns = (): readonly ColumnHeading[] => [
  { key: "name", label: messages.text("columnName") },
  { key: "what", label: messages.text("columnWhat") },
  { key: "when", label: messages.text("columnWhen") },
  { key: "next", label: messages.text("columnNext") },
  { key: "last", label: messages.text("columnLast") },
  { key: "model", label: messages.text("columnModel") },
];

const Subline = <Msg>(
  html: Html.H<Msg>,
  text: LocalizedText,
): ReturnType<Html.H<Msg>["p"]["attr"]> => Text(html.p, { size: "xs", quiet: true }).children(text);

const RunSummary = <Msg>({
  html,
  run,
}: Readonly<{ html: Html.H<Msg>; run: ScheduleRun }>): ReturnType<Html.H<Msg>["div"]["attr"]> => {
  const created = verbatim(minuteOf(run.createdAt));
  return Cluster(html.div, { gap: "sm", align: "baseline" }).children(
    RunState({ html, run }),
    Text(html.span, { size: "xs", quiet: true, numeric: true }).children(created),
    ThreadLink({ html, run }),
  );
};

const LastRun = <Msg>({
  html,
  run,
}: Readonly<{ html: Html.H<Msg>; run: ScheduleRun | null }>): View.Content<Msg> =>
  pipe(
    Option.fromNullOr(run),
    Option.match({
      onNone: () => Text(html.span, { quiet: true }).children(messages.text("schedulesPageNever")),
      onSome: (found) => RunSummary({ html, run: found }),
    }),
  );

const NameCell = <Msg>({
  html,
  schedule,
}: Readonly<{ html: Html.H<Msg>; schedule: ScheduleView }>): ReturnType<
  Html.H<Msg>["td"]["attr"]
> => {
  const route = AppRoute.Schedule({ params: { id: schedule.id } });
  const project = pipe(
    Option.fromNullOr(schedule.project),
    Option.map((name) => Subline(html, verbatim(name))),
    Option.getOrNull,
  );
  const link = Link(html, { href: AppRoute.print(route), quiet: true });
  return TableCell(html).children(
    Text(link, { bold: true }).children(verbatim(schedule.name)),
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
}: Readonly<{ html: Html.H<Msg>; schedule: ScheduleView }>): ReturnType<
  Html.H<Msg>["tr"]["attr"]
> => {
  const when = [
    Text(html.p, { size: "sm" }).children(dayLabelOf(schedule)),
    Subline(html, timesLabelOf(schedule)),
  ];
  return TableRow(html)
    .key(schedule.id)
    .children(
      NameCell({ html, schedule }),
      TableCell(html).children(verbatim(schedule.description)),
      TableCell(html).children(...when),
      TableCell(html, { numeric: true }).children(nextOf(schedule)),
      TableCell(html).children(LastRun({ html, run: schedule.lastRun })),
      TableCell(html, { mono: true }).children(modelLabelOf(schedule)),
    );
};

const ScheduleRows = <Msg>({
  html,
  schedules,
}: Readonly<{
  html: Html.H<Msg>;
  schedules: readonly ScheduleView[];
}>): ReturnType<Html.H<Msg>["tbody"]["attr"]> =>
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
      Text(html.p, { size: "sm", quiet: true }).children(messages.text("schedulesPageEmpty")),
    onNonEmpty: (some) =>
      Table(html, {
        label: messages.text("schedulesPageTitle"),
        children: [ColumnHeadings(html, columns()), ScheduleRows({ html, schedules: some })],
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
    shown(html, together({ schedules: html.queries.schedules }), ({ schedules }) =>
      scheduleSection(html, schedules),
    ),
});
