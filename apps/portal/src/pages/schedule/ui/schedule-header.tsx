import type { ScheduleView } from "@masseater.dev/portal-protocol";
import type { ReactNode } from "react";

export const ScheduleHeader = ({ schedule }: Readonly<{ schedule: ScheduleView }>): ReactNode => (
  <header className="flex flex-col gap-2">
    <p className="text-muted-foreground font-mono text-xs">{schedule.id}</p>
    <h1 className="text-std-24B-150 break-words">{schedule.name}</h1>
    <p className="text-muted-foreground text-sm">{schedule.description}</p>
  </header>
);
