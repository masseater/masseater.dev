import type { ScheduleDetail } from "@masseater.dev/portal-protocol";
import { Array as Arr, Option, pipe } from "effect";
import type { ReactNode } from "react";

import { dayLabelOf, minuteOf, stateLabelOf, timesLabelOf } from "#/entities/schedule/index.ts";
import { Card, CardHeader } from "#/shared/ui/index.ts";

import { DefinitionFact } from "./definition-fact.tsx";
import { Fact } from "./fact.tsx";

const TEXT = {
  title: "いつ・何で",
  when: "いつ",
  next: "次の 3 回",
  cron: "cron",
  model: "モデル",
  project: "対象",
  state: "状態",
  none: "—",
  defaultModel: "既定",
} as const;

const nextRunsOf = (runs: readonly number[]): string =>
  Arr.match(runs, {
    onEmpty: () => TEXT.none,
    onNonEmpty: (found) => pipe(found, Arr.map(minuteOf), Arr.join(" / ")),
  });

const projectFact = (project: string): ReactNode => (
  <Fact key={project} label={TEXT.project}>
    {project}
  </Fact>
);

export const WhenCard = ({ schedule }: Readonly<{ schedule: ScheduleDetail }>): ReactNode => (
  <Card>
    <CardHeader title={TEXT.title} />
    <dl className="flex flex-col gap-2 text-sm">
      <Fact label={TEXT.when}>{`${dayLabelOf(schedule)} ${timesLabelOf(schedule)}`}</Fact>
      <Fact label={TEXT.next}>{nextRunsOf(schedule.nextRuns)}</Fact>
      <Fact label={TEXT.cron}>{`${schedule.cron}（${schedule.timezone}）`}</Fact>
      <Fact label={TEXT.model}>
        {pipe(
          Option.fromNullOr(schedule.model),
          Option.getOrElse(() => TEXT.defaultModel),
        )}
      </Fact>
      {pipe(Option.fromNullOr(schedule.project), Option.map(projectFact), Option.getOrNull)}
      <Fact label={TEXT.state}>{stateLabelOf(schedule)}</Fact>
      <DefinitionFact />
    </dl>
  </Card>
);
