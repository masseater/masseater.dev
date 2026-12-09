import { Array as Arr, DateTime, Option, String as Str, pipe } from "effect";

/** @hime5 watashi-mcp.life-record.life-calendar.period */
export type Period = Readonly<{ from: string; to: string }>;

/** @hime5 watashi-mcp.life-calendar.monday */
const MONDAY = 1;

/** @hime5 watashi-mcp.life-calendar.one-day */
const ONE_DAY = 1;

/** @hime5 watashi-mcp.life-calendar.month-length */
const MONTH_LENGTH = 7;

/** @hime5 watashi-mcp.life-calendar.midnight */
const MIDNIGHT = "T00:00:00Z";

/** @hime5 watashi-mcp.life-calendar.max-days */
const MAX_DAYS = 3660;

/** @hime5 watashi-mcp.life-calendar.first-offset */
const FIRST_OFFSET = 0;

const dayTime = (day: string): Option.Option<DateTime.Utc> => DateTime.make(`${day}${MIDNIGHT}`);

export const shiftDays =
  (days: number) =>
  (day: string): string =>
    pipe(
      dayTime(day),
      Option.map((time) => pipe(time, DateTime.add({ days }), DateTime.formatIsoDateUtc)),
      Option.getOrElse(() => day),
    );

export const daysBetween = ({ from, to }: Period): readonly string[] =>
  pipe(
    Arr.range(FIRST_OFFSET, MAX_DAYS),
    Arr.map((offset) => shiftDays(offset)(from)),
    Arr.takeWhile((day) => day <= to),
  );

export const weekStartOf = (day: string): string =>
  pipe(
    dayTime(day),
    Option.map((time) =>
      pipe(time, DateTime.startOf("week", { weekStartsOn: MONDAY }), DateTime.formatIsoDateUtc),
    ),
    Option.getOrElse(() => day),
  );

export const monthOf = (day: string): string => pipe(day, Str.takeLeft(MONTH_LENGTH));

export const previousPeriod = ({ from, to }: Period): Period => {
  const length = Arr.length(daysBetween({ from, to }));
  return { from: shiftDays(-length)(from), to: shiftDays(-ONE_DAY)(from) };
};
