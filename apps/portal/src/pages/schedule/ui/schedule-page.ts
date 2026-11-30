import type { View } from "@effect/ui";
import { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { ScheduleDetail, ScheduleRun } from "@masseater.dev/portal-protocol";
import { Array as Arr, Option, Schema, pipe } from "effect";

import {
  DEFINITION_PATH,
  DEFINITION_URL,
  ReadSchedule,
  RunState,
  ThreadLink,
  dayLabelOf,
  minuteOf,
  modelLabelOf,
  stateLabelOf,
  timesLabelOf,
} from "#/entities/schedule/index.ts";
import { AppRoute } from "#/shared/routes/index.ts";
import { Card, CardHeader, Loaded, Row, RowList } from "#/shared/ui/index.ts";

const TEXT = {
  missing: "見つからない",
  prompt: "実行される指示",
  promptNote: "モデルに渡る文そのまま",
  runs: "実行の記録",
  none: "まだ実行されていない",
  newest: "新しい順",
  manual: "手動",
  taken: "取り出し",
  replied: "返信",
  reply: "返信の本文",
  when: "いつ・何で",
  whenFact: "いつ",
  next: "次の 3 回",
  cron: "cron",
  model: "モデル",
  project: "対象",
  state: "状態",
  definition: "定義",
  dash: "—",
} as const;

const stampOf = (label: string, at: number | null): Option.Option<string> =>
  pipe(
    Option.fromNullOr(at),
    Option.map((time) => `${label} ${minuteOf(time)}`),
  );

const timesOf = ({ takenAt, repliedAt }: ScheduleRun): string =>
  pipe(
    [stampOf(TEXT.taken, takenAt), stampOf(TEXT.replied, repliedAt)],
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
    Option.map((found) => found.span.class("text-muted-foreground text-xs").children(TEXT.manual)),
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
        html.summary.class("text-muted-foreground cursor-pointer text-sm").children(TEXT.reply),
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
  return Row({
    html,
    lead: minuteOf(slotOf(run)),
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
    onEmpty: () => TEXT.dash,
    onNonEmpty: (found) => pipe(found, Arr.map(minuteOf), Arr.join(" / ")),
  });

const ProjectFact = <Msg>({
  html,
  schedule,
}: Readonly<{ html: Html.H<Msg>; schedule: ScheduleDetail }>): HtmlElement<Msg, "div"> | null =>
  pipe(
    Option.fromNullOr(schedule.project),
    Option.map((project) => Fact({ html, label: TEXT.project, children: [project] })),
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
  const when = `${dayLabelOf(schedule)} ${timesLabelOf(schedule)}`;
  const cron = `${schedule.cron}（${schedule.timezone}）`;
  const facts = html.dl
    .class("flex flex-col gap-2 text-sm")
    .children(
      Fact({ html, label: TEXT.whenFact, children: [when] }),
      Fact({ html, label: TEXT.next, children: [nextRunsOf(schedule)] }),
      Fact({ html, label: TEXT.cron, children: [cron] }),
      Fact({ html, label: TEXT.model, children: [modelLabelOf(schedule)] }),
      ProjectFact({ html, schedule }),
      Fact({ html, label: TEXT.state, children: [stateLabelOf(schedule)] }),
      Fact({ html, label: TEXT.definition, children: [DefinitionLink(html)] }),
    );
  return Card(html).children(CardHeader({ html, title: TEXT.when, meta: Option.none() }), facts);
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
    CardHeader({ html, title: TEXT.runs, meta: Option.some(TEXT.newest) }),
    Arr.match(runs, {
      onEmpty: () => html.p.class("text-muted-foreground text-sm").children(TEXT.none),
      onNonEmpty: (some) =>
        RowList({ html, label: TEXT.runs }).children(runRows({ html, runs: some })),
    }),
  );

const ScheduleBody = <Msg>({
  html,
  schedule,
}: Readonly<{ html: Html.H<Msg>; schedule: ScheduleDetail }>): HtmlElement<Msg, "div"> => {
  const header = html.header
    .class("flex flex-col gap-2")
    .children(
      html.p.class("text-muted-foreground font-mono text-xs").children(schedule.id),
      html.h1.class("text-std-24B-150 break-words").children(schedule.name),
      html.p.class("text-muted-foreground text-sm").children(schedule.description),
    );
  const prompt = Card(html).children(
    CardHeader({ html, title: TEXT.prompt, meta: Option.some(TEXT.promptNote) }),
    html.pre.class("font-mono text-sm break-words whitespace-pre-wrap").children(schedule.prompt),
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
            onNone: () => html.p.class("text-muted-foreground").children(TEXT.missing),
            onSome: (schedule) => ScheduleBody({ html, schedule }),
          }),
        ),
    }),
});
