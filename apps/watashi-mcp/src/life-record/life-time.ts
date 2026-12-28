import { DateTime, Effect, Option, Result, String as Str, pipe } from "effect";

import { MONTH, isCalendarDay } from "#/calendar.ts";

/**
 * @hime5 watashi-mcp.life-time.precisions-by-name
 * @hime5-distinct How precisely a stored date is known, not the input segments of a date field on a screen
 */
const PRECISION = {
  day: "day",
  month: "month",
  year: "year",
} as const;

const PRECISIONS = [PRECISION.day, PRECISION.month, PRECISION.year] as const;

export type Precision = (typeof PRECISIONS)[number];

/** @hime5 watashi-mcp.life-record.life-time.time-value */
export type TimeValue =
  | Readonly<{ kind: "instant"; utc: string; assumedZone: boolean }>
  | Readonly<{ kind: "date"; date: string; precision: Precision }>;

/** @hime5 watashi-mcp.life-record.life-time.time-out */
export type TimeOut =
  | Readonly<{ utc: string; jst: string }>
  | Readonly<{ date: string; precision: Precision }>;

/** @hime5 watashi-mcp.life-record.life-time.day-range */
export type DayRange = Readonly<{ start: string; end: string }>;

/** @hime5 watashi-mcp.life-time.millis-per-hour */
const MILLIS_PER_HOUR = 3_600_000;

/** @hime5 watashi-mcp.life-time.jst-hours */
const JST_HOURS = 9;

/** @hime5 watashi-mcp.life-time.jst-offset */
const JST_OFFSET = JST_HOURS * MILLIS_PER_HOUR;

/** @hime5 watashi-mcp.life-time.jst-suffix */
const JST_SUFFIX = "+09:00";

/** @hime5 watashi-mcp.life-time.year */
const YEAR = /^\d{4}$/u;

/** @hime5 watashi-mcp.life-time.instant */
const INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,9})?)?(?:Z|[+-]\d{2}:?\d{2})?$/u;

/** @hime5 watashi-mcp.life-time.last-month */
const LAST_MONTH = "12";

/** @hime5 watashi-mcp.life-time.first-day */
const FIRST_DAY = "01";

/** @hime5 watashi-mcp.life-time.last-day */
const LAST_DAY = "31";

/** @hime5 watashi-mcp.life-time.minutes-end */
const MINUTES_END = 16;

/** @hime5 watashi-mcp.life-time.date-length */
const DATE_LENGTH = 10;

/** @hime5 watashi-mcp.life-time.time-format */
const TIME_FORMAT =
  "Use ISO 8601: 2026-11-08T19:00+09:00, 2026-11-08T10:00Z, 2026-11-08, 2024-03 or 2010.";

const parseInstant = (input: string, assumedZone: boolean): Result.Result<TimeValue, string> =>
  pipe(
    DateTime.make(input),
    Option.match({
      onNone: () => Result.fail(`"${input}" is not a valid time. ${TIME_FORMAT}`),
      onSome: (time) =>
        Result.succeed({ kind: "instant" as const, utc: DateTime.formatIso(time), assumedZone }),
    }),
  );

/** @hime5 watashi-mcp.life-time.zone */
const ZONE = /(?:Z|[+-]\d{2}:?\d{2})$/u;

const precisionOf = (date: string): Precision => {
  if (YEAR.test(date)) {
    return PRECISION.year;
  }
  if (MONTH.test(date)) {
    return PRECISION.month;
  }
  return PRECISION.day;
};

const isDate = (input: string): boolean =>
  YEAR.test(input) || MONTH.test(input) || isCalendarDay(input);

export const parseTime = (input: string): Result.Result<TimeValue, string> => {
  if (isDate(input)) {
    return Result.succeed({ kind: "date", date: input, precision: precisionOf(input) });
  }
  if (!INSTANT.test(input) || !isCalendarDay(pipe(input, Str.takeLeft(DATE_LENGTH)))) {
    return Result.fail(`"${input}" is not a valid time. ${TIME_FORMAT}`);
  }
  if (ZONE.test(input)) {
    return parseInstant(input, false);
  }
  return parseInstant(`${input}${JST_SUFFIX}`, true);
};

export const storedOf = (value: TimeValue): string => {
  if (value.kind === "instant") {
    return value.utc;
  }
  return value.date;
};

const inJst = (utc: string): Option.Option<DateTime.Zoned> =>
  pipe(
    DateTime.make(utc),
    Option.map((time) => DateTime.setZoneOffset(time, JST_OFFSET)),
  );

const jstIso = (utc: string): string =>
  pipe(
    inJst(utc),
    Option.map((zoned) =>
      zoned.pipe(DateTime.formatIsoOffset, Str.takeLeft(MINUTES_END), Str.concat(JST_SUFFIX)),
    ),
    Option.getOrElse(() => utc),
  );

export const jstDayOf = (utc: string): string =>
  pipe(
    inJst(utc),
    Option.map(DateTime.formatIsoDate),
    Option.getOrElse(() => pipe(utc, Str.takeLeft(DATE_LENGTH))),
  );

const isInstant = (stored: string): boolean => pipe(stored, Str.includes("T"));

export const timeOut = (stored: string): TimeOut => {
  if (isInstant(stored)) {
    return { utc: stored, jst: jstIso(stored) };
  }
  return { date: stored, precision: precisionOf(stored) };
};

const lastDayOfMonth = (month: string): string =>
  pipe(
    DateTime.make(`${month}-${FIRST_DAY}T00:00:00Z`),
    Option.map((start) =>
      pipe(
        start,
        DateTime.add({ months: 1 }),
        DateTime.add({ days: -1 }),
        DateTime.formatIsoDateUtc,
      ),
    ),
    Option.getOrElse(() => `${month}-${LAST_DAY}`),
  );

export const dayRangeOf = (stored: string): DayRange => {
  if (isInstant(stored)) {
    const day = jstDayOf(stored);
    return { start: day, end: day };
  }
  const precision = precisionOf(stored);
  if (precision === "year") {
    return {
      start: `${stored}-${FIRST_DAY}-${FIRST_DAY}`,
      end: `${stored}-${LAST_MONTH}-${LAST_DAY}`,
    };
  }
  if (precision === "month") {
    return { start: `${stored}-${FIRST_DAY}`, end: lastDayOfMonth(stored) };
  }
  return { start: stored, end: stored };
};

/** @hime5 watashi-mcp.life-time.today-jst */
export const todayJst: Effect.Effect<string> = DateTime.now.pipe(
  Effect.map((now) => now.pipe(DateTime.formatIso, jstDayOf)),
);

export const dayBound =
  (edge: keyof DayRange) =>
  (input: string | undefined): Option.Option<string> =>
    pipe(
      Option.fromUndefinedOr(input),
      Option.flatMap((text) => Result.getSuccess(parseTime(text))),
      Option.map((time) => dayRangeOf(storedOf(time))[edge]),
    );

export const isDayPrecise = (stored: string): boolean =>
  isInstant(stored) || precisionOf(stored) === PRECISION.day;
