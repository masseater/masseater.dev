import type { ScheduleDetail } from "@masseater.dev/portal-protocol";
import type { ReactNode } from "react";

import { PromptCard } from "./prompt-card.tsx";
import { WhenCard } from "./when-card.tsx";

export const LeftColumn = ({ schedule }: Readonly<{ schedule: ScheduleDetail }>): ReactNode => (
  <div className="flex flex-col gap-5">
    <PromptCard prompt={schedule.prompt} />
    <WhenCard schedule={schedule} />
  </div>
);
