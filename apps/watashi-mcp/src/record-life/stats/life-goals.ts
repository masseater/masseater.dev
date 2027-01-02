import { Array as Arr, Option, Predicate, Record as Rec, pipe } from "effect";

import { AGGREGATE, NO_TEXT, textAt, dayRangeOf } from "#/life-record/index.ts";
import type { Body } from "#/life-record/index.ts";

import { monthOf, shiftDays, weekStartOf } from "./life-calendar.ts";
import type { Period } from "./life-calendar.ts";
import { LIFE_BUCKET } from "./life-groups.ts";
import { computeStats } from "./life-stats.ts";
import type { MetricStats, StatsData } from "./life-stats.ts";

/** @hime5 watashi-mcp.life-record.life-goals.goal-period */
export type GoalPeriod = Period &
  Readonly<{ value?: number; achieved?: boolean; inProgress?: boolean }>;

/** @hime5 watashi-mcp.life-record.life-goals.goal-scope */
type GoalScope = Readonly<{ today: string; count: number; start: string; end: string }>;

/** @hime5 watashi-mcp.life-record.life-goals.goal */
export type Goal = Readonly<{ body: Body; dayStart: string; dayEnd: string }>;

/** @hime5 watashi-mcp.life-record.life-goals.goal-target */
type GoalTarget = Readonly<{ target: number; comparison: string; today: string }>;

/** @hime5 watashi-mcp.life-goals.current-month-count */
const CURRENT_MONTH_COUNT = 1;

/** @hime5 watashi-mcp.life-goals.day-step */
const DAY_STEP = 1;

/** @hime5 watashi-mcp.life-goals.none-left */
const NONE_LEFT = 0;

/** @hime5 watashi-mcp.life-goals.week-length */
const WEEK_LENGTH = 7;

/** @hime5 watashi-mcp.life-goals.last-of-week */
const LAST_OF_WEEK = 6;

/** @hime5 watashi-mcp.life-goals.first-of-month */
const FIRST_OF_MONTH = "-01";

const dayPeriod = (day: string): Period => ({ from: day, to: day });

const dayPeriods = (today: string, count: number): readonly Period[] =>
  Arr.makeBy(count, (index) => dayPeriod(shiftDays(-index)(today)));

const weekOf = (from: string): Period => ({ from, to: shiftDays(LAST_OF_WEEK)(from) });

const weekPeriods = (today: string, count: number): readonly Period[] => {
  const start = weekStartOf(today);
  return Arr.makeBy(count, (index) => weekOf(shiftDays(-index * WEEK_LENGTH)(start)));
};

const previousMonth = (month: string): string =>
  monthOf(shiftDays(-DAY_STEP)(`${month}${FIRST_OF_MONTH}`));

const monthsBack = (month: string, count: number): readonly string[] => {
  if (count <= NONE_LEFT) {
    return [];
  }
  return [month, ...monthsBack(previousMonth(month), count - CURRENT_MONTH_COUNT)];
};

const monthPeriod = (month: string): Period => {
  const range = dayRangeOf(month);
  return { from: range.start, to: range.end };
};

const monthPeriods = (today: string, count: number): readonly Period[] =>
  pipe(monthsBack(monthOf(today), count), Arr.map(monthPeriod));

const periodsOf = (period: string, { today, count }: GoalScope): readonly Period[] => {
  if (period === "day") {
    return dayPeriods(today, count);
  }
  if (period === "week") {
    return weekPeriods(today, count);
  }
  return monthPeriods(today, count);
};

const laterOf = (day: string, bound: string): string => {
  if (bound !== NO_TEXT && bound > day) {
    return bound;
  }
  return day;
};

const earlierOf = (day: string, bound: string): string => {
  if (bound !== NO_TEXT && bound < day) {
    return bound;
  }
  return day;
};

const clipped =
  ({ start, end }: GoalScope) =>
  (period: Period): Option.Option<Period> =>
    Option.liftPredicate(
      { from: laterOf(period.from, start), to: earlierOf(period.to, end) },
      (clip) => clip.from <= clip.to,
    );

const numberAt =
  (key: string) =>
  (body: Body): Option.Option<number> =>
    pipe(Rec.get(body, key), Option.filter(Predicate.isNumber));

const valueOf = (stats: MetricStats): Option.Option<number> => {
  const value = Option.fromUndefinedOr(stats.value);
  if (stats.aggregate === AGGREGATE.sum) {
    return Option.orElseSome(value, () => NONE_LEFT);
  }
  return value;
};

const isAchieved =
  ({ target, comparison }: GoalTarget) =>
  (value: number): boolean => {
    if (comparison === "atMost") {
      return value <= target;
    }
    return value >= target;
  };

const progressOf =
  (data: StatsData, metric: string, goal: GoalTarget) =>
  (period: Period): GoalPeriod => {
    const value = pipe(
      computeStats({
        metrics: [metric],
        period,
        bucket: LIFE_BUCKET.none,
        compare: Option.none(),
      })(data),
      Arr.head,
      Option.flatMap(valueOf),
    );
    return {
      ...period,
      ...Option.match(value, {
        onNone: () => ({}),
        onSome: (present) => ({ value: present, achieved: isAchieved(goal)(present) }),
      }),
      ...Option.match(
        Option.liftPredicate(period, (current) => current.to >= goal.today),
        {
          onNone: () => ({}),
          onSome: () => ({ inProgress: true }),
        },
      ),
    };
  };

/** @hime5 watashi-mcp.life-record.life-goals.goal-context */
export type GoalContext = Readonly<{ data: StatsData; today: string; count: number }>;

export const goalPeriods =
  ({ data, today, count }: GoalContext) =>
  ({ body, dayStart, dayEnd }: Goal): readonly GoalPeriod[] => {
    const scope: GoalScope = { today, count, start: dayStart, end: dayEnd };
    const target = pipe(
      numberAt("target")(body),
      Option.getOrElse(() => NONE_LEFT),
    );
    const goal = { target, comparison: textAt("comparison")(body), today };
    const progress = progressOf(data, textAt("metric")(body), goal);
    return pipe(
      periodsOf(textAt("period")(body), scope),
      Arr.map(clipped(scope)),
      Arr.getSomes,
      Arr.map(progress),
    );
  };
