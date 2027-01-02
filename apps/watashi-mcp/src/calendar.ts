import { DateTime, Option, pipe } from "effect";

/** @hime5 watashi-mcp.calendar.month */
export const MONTH = /^\d{4}-(?:0[1-9]|1[0-2])$/u;

export const monthEnd = (month: string): string =>
  pipe(
    DateTime.make(`${month}-01T00:00:00Z`),
    Option.map((start) => pipe(start, DateTime.endOf("month"), DateTime.formatIsoDateUtc)),
    Option.getOrElse(() => `${month}-31`),
  );
