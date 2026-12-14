import type { HtmlElement } from "@masseater.dev/effect-ui";
import { verbatim } from "@masseater.dev/plover";
import type { ScheduleDetail, ScheduleRun } from "@masseater.dev/portal-protocol";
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
import { Card, CardHeader, Loaded, Row, RowList } from "#/ui/index.ts";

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
}: Readonly<{ html: Html.H<Msg>; run: ScheduleRun }>): HtmlElement<Msg, "span"> | null =>
  pipe(
    Option.liftPredicate(html, () => run.slot === null),
    Option.map((found) =>
      found.span
        .class("text-muted-foreground text-xs")
        .children(messages.text("schedulePageManual")),
    ),
    Option.getOrNull,
  );

const ReplyDetails = <Msg>({
  html,
  run,
}: Readonly<{ html: Html.H<Msg>; run: ScheduleRun }>): HtmlElement<Msg, "details"> | null =>
  pipe(
    Option.fromNullOr(run.reply),
    Option.map((reply) =>
      html.details.children(
        html.summary
          .class("text-muted-foreground cursor-pointer text-sm")
          .children(messages.text("schedulePageReply")),
        html.p.class("mt-2 text-sm break-words whitespace-pre-wrap").children(reply),
      ),
    ),
    Option.getOrNull,
  );

const RunRow = <Msg>({
  html,
  run,
}: Readonly<{ html: Html.H<Msg>; run: ScheduleRun }>): HtmlElement<Msg, "li"> => {
  const summary = html.div
    .class("flex flex-wrap items-baseline gap-x-3")
    .children(
      RunState({ html, run }),
      ManualNote({ html, run }),
      html.span.class("text-muted-foreground text-xs tabular-nums").children(timesOf(run)),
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
}>): HtmlElement<Msg, "div"> =>
  html.div
    .key(label)
    .class("flex gap-4")
    .children(
      html.dt.class("text-muted-foreground w-24 shrink-0").children(label),
      html.dd.class("min-w-0 break-words").children(...children),
    );

const nextRunsOf = (schedule: ScheduleDetail): string =>
  Arr.match(schedule.nextRuns, {
    onEmpty: () => messages.text("schedulePageDash"),
    onNonEmpty: (found) => pipe(found, Arr.map(minuteOf), Arr.join(" / ")),
  });

const ProjectFact = <Msg>({
  html,
  schedule,
}: Readonly<{ html: Html.H<Msg>; schedule: ScheduleDetail }>): HtmlElement<Msg, "div"> | null =>
  pipe(
    Option.fromNullOr(schedule.project),
    Option.map((project) =>
      Fact({ html, label: messages.text("schedulePageProject"), children: [project] }),
    ),
    Option.getOrNull,
  );

const DefinitionLink = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "a"> =>
  html.a
    .class("text-link underline underline-offset-3")
    .attr("href", DEFINITION_URL)
    .children(DEFINITION_PATH);

const WhenCard = <Msg>({
  html,
  schedule,
}: Readonly<{ html: Html.H<Msg>; schedule: ScheduleDetail }>): HtmlElement<Msg, "section"> => {
  const when = messages.text("whenLine", {
    days: dayLabelOf(schedule),
    times: timesLabelOf(schedule),
  });
  const cron = messages.text("cronLine", {
    cron: verbatim(schedule.cron),
    zone: verbatim(schedule.timezone),
  });
  const facts = html.dl.class("flex flex-col gap-2 text-sm").children(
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
}: Readonly<{ html: Html.H<Msg>; runs: readonly ScheduleRun[] }>): readonly HtmlElement<
  Msg,
  "li"
>[] =>
  pipe(
    runs,
    Arr.map((run) => RunRow({ html, run })),
  );

const RunsCard = <Msg>({
  html,
  runs,
}: Readonly<{ html: Html.H<Msg>; runs: readonly ScheduleRun[] }>): HtmlElement<Msg, "section"> =>
  Card(html).children(
    CardHeader({
      html,
      title: messages.text("schedulePageRuns"),
      meta: messages.text("schedulePageNewest"),
    }),
    Arr.match(runs, {
      onEmpty: () =>
        html.p.class("text-muted-foreground text-sm").children(messages.text("schedulePageNone")),
      onNonEmpty: (some) =>
        RowList({ html, label: messages.text("schedulePageRuns") }).children(
          runRows({ html, runs: some }),
        ),
    }),
  );

const ScheduleBody = <Msg>({
  html,
  schedule,
}: Readonly<{ html: Html.H<Msg>; schedule: ScheduleDetail }>): HtmlElement<Msg, "div"> => {
  const header = html.header
    .class("flex flex-col gap-2")
    .children(
      html.p.class("text-muted-foreground font-mono text-xs").children(verbatim(schedule.id)),
      html.h1.class("text-std-24B-150 break-words").children(verbatim(schedule.name)),
      html.p.class("text-muted-foreground text-sm").children(verbatim(schedule.description)),
    );
  const prompt = Card(html).children(
    CardHeader({
      html,
      title: messages.text("schedulePagePrompt"),
      meta: messages.text("schedulePagePromptNote"),
    }),
    html.pre
      .class("font-mono text-sm break-words whitespace-pre-wrap")
      .children(verbatim(schedule.prompt)),
  );
  const side = html.div.class("flex flex-col gap-5").children(prompt, WhenCard({ html, schedule }));
  return html.div
    .class("flex flex-col gap-5")
    .children(
      header,
      html.div
        .class("grid items-start gap-5 lg:grid-cols-2")
        .children(side, RunsCard({ html, runs: schedule.runs })),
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
    Loaded({
      html,
      result: html.queries.schedule,
      onSuccess: (found) =>
        pipe(
          Option.fromNullOr(found),
          Option.match({
            onNone: () =>
              html.p.class("text-muted-foreground").children(messages.text("schedulePageMissing")),
            onSome: (schedule) => ScheduleBody({ html, schedule }),
          }),
        ),
    }),
});
