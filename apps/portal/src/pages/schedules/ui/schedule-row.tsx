import type { ScheduleView } from "@masseater.dev/portal-protocol";
import { Link } from "@tanstack/react-router";
import { Option, pipe } from "effect";
import { useMemo } from "react";
import type { ReactNode } from "react";

import { dayLabelOf, minuteOf, stateLabelOf, timesLabelOf } from "#/entities/schedule/index.ts";

import { LastRun } from "./last-run.tsx";

const CELL = "border-b px-2 py-2.5 align-top";

const TEXT = { defaultModel: "既定", stopped: "—" } as const;

const subline = (text: string): ReactNode => (
  <p className="text-muted-foreground text-xs break-words">{text}</p>
);

export const ScheduleRow = ({ schedule }: Readonly<{ schedule: ScheduleView }>): ReactNode => {
  const params = useMemo(() => ({ id: schedule.id }), [schedule.id]);
  return (
    <tr className="hover:bg-muted data-[on=false]:opacity-60" data-on={schedule.enabled}>
      <td className={CELL}>
        <Link
          className="font-bold underline-offset-3 hover:underline"
          params={params}
          to="/schedules/$id"
        >
          {schedule.name}
        </Link>
        {pipe(Option.fromNullOr(schedule.project), Option.map(subline), Option.getOrNull)}
      </td>
      <td className={CELL}>{schedule.description}</td>
      <td className={CELL}>
        <p className="text-sm">{dayLabelOf(schedule)}</p>
        {subline(timesLabelOf(schedule))}
      </td>
      <td className={`${CELL} tabular-nums`}>
        {pipe(
          Option.fromNullOr(schedule.nextRun),
          Option.map(minuteOf),
          Option.getOrElse(() => TEXT.stopped),
        )}
      </td>
      <td className={CELL}>
        <LastRun run={schedule.lastRun} />
      </td>
      <td className={`${CELL} font-mono text-xs`}>
        {pipe(
          Option.fromNullOr(schedule.model),
          Option.getOrElse(() => TEXT.defaultModel),
        )}
      </td>
      <td className={CELL}>{stateLabelOf(schedule)}</td>
    </tr>
  );
};
