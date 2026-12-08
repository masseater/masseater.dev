import {
  ColumnHeadings,
  RouteLink,
  Table,
  TableBody,
  TableCell,
  TableRow,
} from "@masseater.dev/effect-ui";
import type { ColumnHeading, HtmlElement } from "@masseater.dev/effect-ui";
import type { ScheduleRun, ScheduleView } from "@masseater.dev/portal-protocol";
import { Array as Arr, Option, Schema, pipe } from "effect";
import type { View } from "effect/ui";
import { Html } from "effect/ui/html";

import { AppRoute } from "#/shared/routes/index.ts";
import {
  ReadSchedules,
  RunState,
  ThreadLink,
  dayLabelOf,
  minuteOf,
  modelLabelOf,
  timesLabelOf,
} from "#/shared/schedule/index.ts";
import { LoadedList, Section } from "#/shared/ui/index.ts";

/** @hime5 portal.schedules-page.text */
const TEXT = {
  title: "定期タスク",
  empty: "定期タスクはまだありません",
  never: "まだ無い",
  stopped: "—",
} as const;

/** @hime5 portal.schedules-page.columns */
const COLUMNS: readonly ColumnHeading[] = [
  { label: "名前" },
  { label: "何をするか" },
  { label: "いつ", className: "w-52" },
  { label: "次回", className: "w-36" },
  { label: "前回", className: "w-56" },
  { label: "モデル", className: "w-36" },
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
      onNone: () => html.span.class("text-muted-foreground").children(TEXT.never),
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
      .children(schedule.name),
    project,
  );
};

const nextOf = (schedule: ScheduleView): string =>
  pipe(
    Option.fromNullOr(schedule.nextRun),
    Option.map(minuteOf),
    Option.getOrElse(() => TEXT.stopped),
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
      TableCell(html).class("whitespace-normal").children(schedule.description),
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
    onEmpty: () => html.p.class("text-muted-foreground text-sm").children(TEXT.empty),
    onNonEmpty: (some) =>
      Table({
        html,
        label: TEXT.title,
        children: [
          ColumnHeadings({ html, columns: COLUMNS }),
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
    title: TEXT.title,
    meta: Option.some(`${String(schedules.length)} 件`),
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
