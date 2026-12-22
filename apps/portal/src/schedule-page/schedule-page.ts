import type { ScheduleDetailSchema } from "@masseater.dev/portal-protocol";
import { shown, verbatim } from "@r_masseater/plover";
import {
  Cluster,
  Disclosure,
  DisclosureSummary,
  Grid,
  Heading,
  Link,
  Split,
  Stack,
  Text,
} from "@r_masseater/plover/ui";
import { Array as Arr, Option, Schema, pipe } from "effect";
import type { View } from "effect/ui";
import { Html } from "effect/ui/html";

import { messages } from "#/config/index.ts";
import { AppRoute } from "#/routes/index.ts";
import {
  DEFINITION_PATH,
  DEFINITION_URL,
  ReadSchedule,
  RunState,
  ThreadLink,
  dayLabelOf,
  minuteOf,
  modelLabelOf,
  timesLabelOf,
} from "#/schedule/index.ts";
import { Card, CardHeader, Row, RowList } from "#/ui/index.ts";

type ScheduleDetail = typeof ScheduleDetailSchema.Type;
type ScheduleRun = (typeof ScheduleDetailSchema.Type)["runs"][number];

const stampOf = (label: string, at: number | null): Option.Option<string> =>
  pipe(
    Option.fromNullOr(at),
    Option.map((time) => `${label} ${minuteOf(time)}`),
  );

const timesOf = ({ takenAt, repliedAt }: ScheduleRun): string =>
  pipe(
    [
      stampOf(messages.text("schedulePageTaken"), takenAt),
      stampOf(messages.text("schedulePageReplied"), repliedAt),
    ],
    Arr.getSomes,
    Arr.join(" / "),
  );

const slotOf = (run: ScheduleRun): number =>
  pipe(
    Option.fromNullOr(run.slot),
    Option.getOrElse(() => run.createdAt),
  );

const ManualNote = <Msg>({
  html,
  run,
}: Readonly<{ html: Html.H<Msg>; run: ScheduleRun }>): ReturnType<
  Html.H<Msg>["span"]["attr"]
> | null =>
  pipe(
    Option.liftPredicate(html, () => run.slot === null),
    Option.map((found) =>
      Text(found.span, { size: "xs", quiet: true }).children(messages.text("schedulePageManual")),
    ),
    Option.getOrNull,
  );

const ReplyDetails = <Msg>({
  html,
  run,
}: Readonly<{ html: Html.H<Msg>; run: ScheduleRun }>): ReturnType<
  Html.H<Msg>["details"]["attr"]
> | null =>
  pipe(
    Option.fromNullOr(run.reply),
    Option.map((reply) =>
      Disclosure(html).children(
        DisclosureSummary(html).children(messages.text("schedulePageReply")),
        Text(html.p, { size: "sm", preserve: true }).children(reply),
      ),
    ),
    Option.getOrNull,
  );

const RunRow = <Msg>({
  html,
  run,
}: Readonly<{ html: Html.H<Msg>; run: ScheduleRun }>): ReturnType<Html.H<Msg>["li"]["attr"]> => {
  const summary = Cluster(html.div, { gap: "sm", align: "baseline" }).children(
    RunState({ html, run }),
    ManualNote({ html, run }),
    Text(html.span, { size: "xs", quiet: true, numeric: true }).children(timesOf(run)),
    ThreadLink({ html, run }),
  );
  const slot = minuteOf(slotOf(run));
  return Row({
    html,
    lead: verbatim(slot),
    children: [summary, ReplyDetails({ html, run })],
  }).key(String(run.id));
};

const Fact = <Msg>({
  html,
  label,
  children,
}: Readonly<{
  html: Html.H<Msg>;
  label: string;
  children: View.Children<Msg, never>;
}>): ReturnType<Html.H<Msg>["div"]["attr"]> =>
  Split(html.div.key(label), { width: "xs", gap: "md" }).children(
    Text(html.dt, { quiet: true }).children(label),
    html.dd.children(...children),
  );

const nextRunsOf = (schedule: ScheduleDetail): string =>
  Arr.match(schedule.nextRuns, {
    onEmpty: () => messages.text("schedulePageDash"),
    onNonEmpty: (found) => pipe(found, Arr.map(minuteOf), Arr.join(" / ")),
  });

const ProjectFact = <Msg>({
  html,
  schedule,
}: Readonly<{ html: Html.H<Msg>; schedule: ScheduleDetail }>): ReturnType<
  Html.H<Msg>["div"]["attr"]
> | null =>
  pipe(
    Option.fromNullOr(schedule.project),
    Option.map((project) =>
      Fact({ html, label: messages.text("schedulePageProject"), children: [project] }),
    ),
    Option.getOrNull,
  );

const DefinitionLink = <Msg>(html: Html.H<Msg>): ReturnType<Html.H<Msg>["a"]["attr"]> =>
  Link(html, { href: DEFINITION_URL }).children(DEFINITION_PATH);

const WhenCard = <Msg>({
  html,
  schedule,
}: Readonly<{ html: Html.H<Msg>; schedule: ScheduleDetail }>): ReturnType<
  Html.H<Msg>["section"]["attr"]
> => {
  const when = messages.text("whenLine", {
    days: dayLabelOf(schedule),
    times: timesLabelOf(schedule),
  });
  const cron = messages.text("cronLine", {
    cron: verbatim(schedule.cron),
    zone: verbatim(schedule.timezone),
  });
  const facts = Text(Stack(html.dl, { gap: "sm" }), { size: "sm" }).children(
    Fact({ html, label: messages.text("schedulePageWhenFact"), children: [when] }),
    Fact({ html, label: messages.text("schedulePageNext"), children: [nextRunsOf(schedule)] }),
    Fact({ html, label: messages.text("schedulePageCron"), children: [cron] }),
    Fact({ html, label: messages.text("schedulePageModel"), children: [modelLabelOf(schedule)] }),
    ProjectFact({ html, schedule }),
    Fact({
      html,
      label: messages.text("schedulePageDefinition"),
      children: [DefinitionLink(html)],
    }),
  );
  return Card(html).children(CardHeader({ html, title: messages.text("schedulePageWhen") }), facts);
};

const runRows = <Msg>({
  html,
  runs,
}: Readonly<{ html: Html.H<Msg>; runs: readonly ScheduleRun[] }>): readonly ReturnType<
  Html.H<Msg>["li"]["attr"]
>[] =>
  pipe(
    runs,
    Arr.map((run) => RunRow({ html, run })),
  );

const RunsCard = <Msg>({
  html,
  runs,
}: Readonly<{ html: Html.H<Msg>; runs: readonly ScheduleRun[] }>): ReturnType<
  Html.H<Msg>["section"]["attr"]
> =>
  Card(html).children(
    CardHeader({
      html,
      title: messages.text("schedulePageRuns"),
      meta: messages.text("schedulePageNewest"),
    }),
    Arr.match(runs, {
      onEmpty: () =>
        Text(html.p, { size: "sm", quiet: true }).children(messages.text("schedulePageNone")),
      onNonEmpty: (some) =>
        RowList({ html, label: messages.text("schedulePageRuns") }).children(
          runRows({ html, runs: some }),
        ),
    }),
  );

const ScheduleBody = <Msg>({
  html,
  schedule,
}: Readonly<{ html: Html.H<Msg>; schedule: ScheduleDetail }>): ReturnType<
  Html.H<Msg>["div"]["attr"]
> => {
  const header = Stack(html.header, { gap: "sm" }).children(
    Text(html.p, { size: "xs", quiet: true, mono: true }).children(verbatim(schedule.id)),
    Heading(html, { level: 1, size: "lg" }).children(verbatim(schedule.name)),
    Text(html.p, { size: "sm", quiet: true }).children(verbatim(schedule.description)),
  );
  const prompt = Card(html).children(
    CardHeader({
      html,
      title: messages.text("schedulePagePrompt"),
      meta: messages.text("schedulePagePromptNote"),
    }),
    Text(html.pre, { size: "sm", mono: true, preserve: true }).children(verbatim(schedule.prompt)),
  );
  const side = Stack(html.div, { gap: "lg" }).children(prompt, WhenCard({ html, schedule }));
  return Stack(html.div, { gap: "lg" }).children(
    header,
    Grid(html.div, { gap: "lg", min: "lg" }).children(
      side,
      RunsCard({ html, runs: schedule.runs }),
    ),
  );
};

/** @stability experimental */
export const SchedulePage = Html.component({
  name: "SchedulePage",
  props: Schema.Struct({ route: AppRoute.subset(["Schedule"]) }),
  model: Schema.Struct({}),
  message: Schema.Never,
  queries: {
    schedule: { query: ReadSchedule, args: ({ props }) => ({ id: props.route.params.id }) },
  },
}).make({
  init: () => ({}),
  update: (step) => step.model,
  view: (html) =>
    shown(html, html.queries.schedule, (found) =>
      pipe(
        Option.fromNullOr(found),
        Option.match({
          onNone: () =>
            Text(html.p, { quiet: true }).children(messages.text("schedulePageMissing")),
          onSome: (schedule) => ScheduleBody({ html, schedule }),
        }),
      ),
    ),
});
