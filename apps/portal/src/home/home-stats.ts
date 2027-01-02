import type { CredentialStateSchema } from "@masseater.dev/portal-protocol";
import { Array as Arr, Option, pipe } from "effect";

import { ACTIVITY_KIND } from "#/config/index.ts";
import type { OverviewValue } from "#/money/index.ts";
import { jstMinute } from "#/show-time/index.ts";
import { RECENT_SESSION_LIMIT } from "#/watashi/index.ts";
import type { LifeItemValue, SessionValue } from "#/watashi/index.ts";

import { activitiesOf } from "./activity.ts";
import { boundedText, exactWeeks } from "./bounded-count.ts";
import { missingOf } from "./missing.ts";
import { weekCount } from "./week-count.ts";

type CredentialState = typeof CredentialStateSchema.Type;

/** @hime5 portal.home.home-stats.stats-data */
export type StatsData = Readonly<{
  overview: OverviewValue;
  records: readonly LifeItemValue[];
  sessions: readonly SessionValue[];
  credentials: readonly CredentialState[];
}>;

/** @hime5 portal.home.home-stats.home-stats-value */
export type HomeStatsValue = Readonly<{
  income: number;
  expense: number;
  records: Readonly<{ now: string; before: string }>;
  sessions: Readonly<{ now: string; before: string }>;
  missing: number;
}>;

/** @hime5 portal.home-stats.no-rows */
const NO_ROWS = [] as const;

/** @hime5 portal.home-stats.empty-stats */
const EMPTY_STATS = {
  records: NO_ROWS,
  memos: NO_ROWS,
  sessions: NO_ROWS,
  transactions: NO_ROWS,
  decks: NO_ROWS,
  categories: NO_ROWS,
} as const;

/** @hime5 portal.home-stats.no-money */
const NO_MONEY = { income: 0, expense: 0 } as const;

const monthOf = (overview: OverviewValue): Readonly<{ income: number; expense: number }> =>
  pipe(
    overview.months,
    Arr.findFirst((row) => row.month === overview.period.to),
    Option.getOrElse(() => NO_MONEY),
  );

const recordWeeks = (data: StatsData): HomeStatsValue["records"] => {
  const activities = activitiesOf({ ...EMPTY_STATS, records: data.records });
  const count = weekCount({ activities, kind: ACTIVITY_KIND.record, today: data.overview.asOf });
  return { now: String(count.now), before: String(count.before) };
};

const sessionWeeks = (data: StatsData): HomeStatsValue["sessions"] => {
  const today = data.overview.asOf;
  const activities = activitiesOf({ ...EMPTY_STATS, sessions: data.sessions });
  const count = weekCount({ activities, kind: ACTIVITY_KIND.conversation, today });
  const stamps = pipe(
    data.sessions,
    Arr.map((session) => jstMinute(session.lastAt)),
  );
  const exact = exactWeeks({ stamps, limit: RECENT_SESSION_LIMIT, today });
  return {
    now: boundedText({ count: count.now, exact: exact.now }),
    before: boundedText({ count: count.before, exact: exact.before }),
  };
};

export const homeStatsOf = (data: StatsData): HomeStatsValue => {
  const month = monthOf(data.overview);
  return {
    income: month.income,
    expense: month.expense,
    records: recordWeeks(data),
    sessions: sessionWeeks(data),
    missing: Arr.length(missingOf(data.credentials)),
  };
};
