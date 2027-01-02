import { DateTime, Option, pipe } from "effect";

/** @hime5 portal.week.week */
const WEEK = { days: 6 } as const;

/** @hime5 portal.week.week-before */
const WEEK_BEFORE = { days: 7 } as const;

const shift = ({ day, by }: Readonly<{ day: string; by: Readonly<{ days: number }> }>): string =>
  pipe(
    DateTime.make(`${day}T00:00:00Z`),
    Option.map((time) => pipe(time, DateTime.subtract(by), DateTime.formatIsoDateUtc)),
    Option.getOrElse(() => day),
  );

export const weekStart = (today: string): string => shift({ day: today, by: WEEK });

export const previousWeekStart = (today: string): string =>
  shift({ day: weekStart(today), by: WEEK_BEFORE });
