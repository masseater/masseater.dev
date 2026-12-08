import { cn } from "@r_masseater/react-ui/cn";
import { Array as Arr, pipe } from "effect";
import type { ReactNode } from "react";

import { useLeads, useResearching } from "#/shared/interview/index.ts";

import { LeadItem } from "./lead-item.tsx";

/** @hime5 kikite.lead-section.label */
const LABEL = "調べたこと";

/** @hime5 kikite.lead-section.running */
const RUNNING = "調べています";

export const LeadSection = ({ className }: Readonly<{ className?: string }>): ReactNode => {
  const leads = useLeads();
  const running = useResearching().status === "running";
  return (
    <section className={cn("flex flex-col gap-3 px-5 py-4", className)}>
      <h2 className="text-muted-foreground flex items-baseline gap-2 text-xs font-semibold tracking-wider">
        <span className="max-lg:sr-only">{LABEL}</span>
        {running && <span className="font-normal motion-safe:animate-pulse">{RUNNING}</span>}
      </h2>
      <ul className="flex flex-col gap-3 text-sm leading-relaxed" role="list">
        {pipe(
          leads,
          Arr.reverse,
          Arr.map((lead) => <LeadItem key={lead.topic} lead={lead} />),
        )}
      </ul>
    </section>
  );
};
