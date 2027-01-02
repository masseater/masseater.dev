import { Array as Arr, Effect, Option, Record as Rec, pipe } from "effect";

import type { StoreFailure } from "#/api/index.ts";
import type { Database } from "#/db/index.server.ts";
import { READ_RECORD } from "#/db/index.ts";
import { scanAll } from "#/life-record/index.server.ts";
import { itemOf, ofRecord, dayBound, jstDayOf, todayJst } from "#/life-record/index.ts";
import type { Entry, LifeItem } from "#/life-record/index.ts";

import { loadStatsData } from "./stats/index.server.ts";
import { previousPeriod, shiftDays, goalPeriods, computeStats } from "./stats/index.ts";
import type { Period, GoalPeriod, MetricStats, StatsData } from "./stats/index.ts";

/** @hime5 watashi-mcp.record-life.life-digest.digest-input */
export type DigestInput = Readonly<{ from?: string; to?: string }>;

/** @hime5 watashi-mcp.record-life.life-digest.digest-context */
type DigestContext = Readonly<{ period: Period; today: string; entries: readonly Entry[] }>;

/** @hime5 watashi-mcp.life-digest.server.default-days */
const DEFAULT_DAYS = 6;

/** @hime5 watashi-mcp.life-digest.server.goal-lookback */
const GOAL_LOOKBACK = 6;

/** @hime5 watashi-mcp.life-digest.server.no-values */
const NO_VALUES = 0;

const inPeriod =
  ({ from, to }: Period) =>
  (day: string): boolean =>
    day >= from && day <= to;

const periodOf = (input: DigestInput, today: string): Period => {
  const to = pipe(
    dayBound("end")(input.to),
    Option.getOrElse(() => today),
  );
  const from = pipe(
    dayBound("start")(input.from),
    Option.getOrElse(() => shiftDays(-DEFAULT_DAYS)(to)),
  );
  return { from, to };
};

const eventsIn = ({ period, entries }: DigestContext): readonly Entry[] =>
  pipe(
    entries,
    Arr.filter(ofRecord("life_event")),
    Arr.filter((entry) => inPeriod(period)(entry.row.dayEnd)),
  );

const hasRecords = (stats: MetricStats): boolean =>
  stats.daysLogged > NO_VALUES ||
  pipe(
    Option.fromUndefinedOr(stats.compare),
    Option.exists((compare) => compare.daysLogged > NO_VALUES),
  );

const metricsOf =
  ({ period, entries }: DigestContext) =>
  (data: StatsData): readonly MetricStats[] => {
    const metrics = pipe(
      entries,
      Arr.filter(ofRecord("metric_definition")),
      Arr.map((entry) => entry.row.label),
    );
    const request = {
      metrics,
      period,
      bucket: "none" as const,
      compare: Option.some(previousPeriod(period)),
      where: [],
      groupBy: Option.none(),
    };
    return pipe(computeStats(request)(data), Arr.filter(hasRecords));
  };

const overlaps =
  ({ from, to }: Period) =>
  (other: Period): boolean =>
    other.from <= to && other.to >= from;

/** @hime5 watashi-mcp.record-life.life-digest.goal */
type Goal = LifeItem & Readonly<{ periods: readonly GoalPeriod[] }>;

/** @hime5 watashi-mcp.record-life.life-digest.digest */
export type Digest = Readonly<{
  period: Period;
  kindCounts: Readonly<Record<string, number>>;
  metrics: readonly MetricStats[];
  goals: readonly Goal[];
  todosDone: readonly LifeItem[];
  todosAdded: readonly LifeItem[];
  openTodos: readonly LifeItem[];
  upcoming: readonly LifeItem[];
  factChanges: readonly LifeItem[];
  media: readonly LifeItem[];
  eventsWithoutValues: readonly LifeItem[];
  lastReflection: LifeItem | null;
}>;

const goalsOf =
  (context: DigestContext) =>
  (data: StatsData): readonly Goal[] => {
    const periodsOf = goalPeriods({ data, today: context.period.to, count: GOAL_LOOKBACK });
    const overlapping = overlaps(context.period);
    return pipe(
      context.entries,
      Arr.filter(ofRecord("metric_goal")),
      Arr.map((entry) => ({
        ...itemOf(context.today)(entry),
        periods: pipe(
          periodsOf({ body: entry.body, dayStart: entry.row.dayStart, dayEnd: entry.row.dayEnd }),
          Arr.filter(overlapping),
        ),
      })),
    );
  };

const changedIn =
  (period: Period) =>
  (entry: Entry): boolean =>
    inPeriod(period)(jstDayOf(entry.row.updatedAt));

const createdIn =
  (period: Period) =>
  (entry: Entry): boolean =>
    inPeriod(period)(jstDayOf(entry.row.createdAt));

const itemsWhere =
  (context: DigestContext, record: string) =>
  (test: (entry: Entry) => boolean): readonly LifeItem[] =>
    pipe(
      context.entries,
      Arr.filter(ofRecord(record)),
      Arr.filter(test),
      Arr.map(itemOf(context.today)),
    );

const factChanged =
  (period: Period) =>
  (entry: Entry): boolean =>
    inPeriod(period)(entry.row.dayStart) || inPeriod(period)(entry.row.dayEnd);

const isDone = (entry: Entry): boolean => entry.row.label === "done";

const isOpen = (entry: Entry): boolean => entry.row.label === "open";

const isUpcoming =
  (today: string) =>
  (entry: Entry): boolean =>
    entry.row.dayStart > today;

const withoutValues = (entry: Entry): boolean => pipe(Rec.get(entry.body, "values"), Option.isNone);

const lastReflection = ({ period, entries, today }: DigestContext): Option.Option<LifeItem> =>
  pipe(
    entries,
    Arr.filter(ofRecord("owner_reflection")),
    Arr.filter((entry) => entry.row.dayEnd < period.from),
    Arr.head,
    Option.map(itemOf(today)),
  );

const digestOf = (context: DigestContext, data: StatsData): Digest => {
  const { period } = context;
  const events = eventsIn(context);
  return {
    period,
    kindCounts: pipe(
      events,
      Arr.groupBy((entry: Entry) => entry.row.label),
      Rec.map(Arr.length),
    ),
    metrics: metricsOf(context)(data),
    goals: goalsOf(context)(data),
    todosDone: itemsWhere(context, "todo")((entry) => isDone(entry) && changedIn(period)(entry)),
    todosAdded: itemsWhere(context, "todo")(createdIn(period)),
    openTodos: itemsWhere(context, "todo")(isOpen),
    upcoming: itemsWhere(context, "life_event")(isUpcoming(context.today)),
    factChanges: itemsWhere(context, "profile_fact")(factChanged(period)),
    media: itemsWhere(context, "media_item")(changedIn(period)),
    eventsWithoutValues: pipe(events, Arr.filter(withoutValues), Arr.map(itemOf(context.today))),
    lastReflection: Option.getOrNull(lastReflection(context)),
  };
};

export const lifeDigest = Effect.fn(function* lifeDigest(
  input: DigestInput,
): Effect.fn.Return<Digest, StoreFailure, Database> {
  const today = yield* todayJst;
  const entries = yield* scanAll([
    READ_RECORD.lifeEvent,
    READ_RECORD.metricDefinition,
    READ_RECORD.metricGoal,
    READ_RECORD.todo,
    READ_RECORD.profileFact,
    READ_RECORD.mediaItem,
    READ_RECORD.ownerReflection,
  ]);
  const data = yield* loadStatsData;
  return digestOf({ period: periodOf(input, today), today, entries }, data);
});
