import type { ScheduleRun } from "@masseater.dev/portal-protocol";
import { Array as Arr, pipe } from "effect";
import type { ReactNode } from "react";

import { Card, CardHeader, RowList } from "#/shared/ui/index.ts";

import { RunRow } from "./run-row.tsx";

const TEXT = { title: "実行の記録", none: "まだ実行されていない", newest: "新しい順" } as const;

export const RunsCard = ({ runs }: Readonly<{ runs: readonly ScheduleRun[] }>): ReactNode => (
  <Card>
    <CardHeader meta={TEXT.newest} title={TEXT.title} />
    {Arr.isReadonlyArrayEmpty(runs) && <p className="text-muted-foreground text-sm">{TEXT.none}</p>}
    {Arr.isReadonlyArrayNonEmpty(runs) && (
      <RowList label={TEXT.title}>
        {pipe(
          runs,
          Arr.map((run) => <RunRow key={run.id} run={run} />),
        )}
      </RowList>
    )}
  </Card>
);
