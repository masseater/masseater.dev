import { Option, pipe } from "effect";
import type { ReactNode } from "react";

import { useSchedule } from "#/pages/schedule/api/schedule-query.ts";

import { Columns } from "./columns.tsx";
import { ScheduleHeader } from "./schedule-header.tsx";

const MISSING = "見つからない";

export const SchedulePage = (): ReactNode =>
  pipe(
    Option.fromNullOr(useSchedule()),
    Option.match({
      onNone: () => <p className="text-muted-foreground">{MISSING}</p>,
      onSome: (schedule) => (
        <div className="flex flex-col gap-5">
          <ScheduleHeader schedule={schedule} />
          <Columns schedule={schedule} />
        </div>
      ),
    }),
  );
