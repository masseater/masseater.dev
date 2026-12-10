import type { Activity, ActivityKind } from "./activity.ts";
import { countSince } from "./activity.ts";
import { previousWeekStart, weekStart } from "./week.ts";

/** @hime5 portal.home.week-count.week-count */
export type WeekCount = Readonly<{ now: number; before: number }>;

/** @stability experimental */
export const weekCount = ({
  activities,
  kind,
  today,
}: Readonly<{ activities: readonly Activity[]; kind: ActivityKind; today: string }>): WeekCount => {
  const now = countSince({ activities, kind, since: weekStart(today) });
  const total = countSince({ activities, kind, since: previousWeekStart(today) });
  return { now, before: total - now };
};
