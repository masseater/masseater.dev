import type { ScheduleDetail } from "@masseater.dev/portal-protocol";
import type { ReactNode } from "react";

import { LeftColumn } from "./left-column.tsx";
import { RunsCard } from "./runs-card.tsx";

export const Columns = ({ schedule }: Readonly<{ schedule: ScheduleDetail }>): ReactNode => (
  <div className="grid items-start gap-5 lg:grid-cols-2">
    <LeftColumn schedule={schedule} />
    <RunsCard runs={schedule.runs} />
  </div>
);
