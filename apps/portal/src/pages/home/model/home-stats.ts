import type { CredentialState } from "@masseater.dev/portal-protocol";
import { Array as Arr, Option, pipe } from "effect";

import type { OverviewValue } from "#/entities/money/index.ts";
import { RECENT_SESSION_LIMIT } from "#/entities/watashi/index.ts";
import type { LifeItemValue, SessionValue } from "#/entities/watashi/index.ts";
import { jstMinute } from "#/shared/model/index.ts";

import { activitiesOf } from "./activity.ts";
import { boundedText, exactWeeks } from "./bounded-count.ts";
import { missingOf } from "./missing.ts";
import { weekCount } from "./week-count.ts";

export type StatsData = Readonly<{
  overview: OverviewValue;
  records: readonly LifeItemValue[];
  sessions: readonly SessionValue[];
  credentials: readonly CredentialState[];
}>;

export type HomeStatsValue = Readonly<{
  income: number;
  expense: number;
  records: Readonly<{ now: string; before: string }>;
  sessions: Readonly<{ now: string; before: string }>;
  missing: number;
}>;

const NO_ROWS = [] as const;

const EMPTY = {
  records: NO_ROWS,
  memos: NO_ROWS,
  sessions: NO_ROWS,
  transactions: NO_ROWS,
  decks: NO_ROWS,
  categories: NO_ROWS,
} as const;

const ZERO = { income: 0, expense: 0 } as const;

const monthOf = (overview: OverviewValue): Readonly<{ income: number; expense: number }> =>
  pipe(
    overview.months,
    Arr.findFirst((row) => row.month === overview.period.to),
    Option.getOrElse(() => ZERO),
  );

const recordWeeks = (data: StatsData): HomeStatsValue["records"] => {
  const activities = activitiesOf({ ...EMPTY, records: data.records });
  const count = weekCount({ activities, kind: "record", today: data.overview.asOf });
  return { now: String(count.now), before: String(count.before) };
};

const sessionWeeks = (data: StatsData): HomeStatsValue["sessions"] => {
  const today = data.overview.asOf;
  const activities = activitiesOf({ ...EMPTY, sessions: data.sessions });
  const count = weekCount({ activities, kind: "conversation", today });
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
