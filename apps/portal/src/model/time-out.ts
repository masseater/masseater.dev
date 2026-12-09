import { Schema, String as Str, pipe } from "effect";

/** @hime5 portal.model.time-out.instant */
const Instant = Schema.Struct({ utc: Schema.String, jst: Schema.String });

/** @hime5 portal.model.time-out.date-only */
const DateOnly = Schema.Struct({ date: Schema.String, precision: Schema.String });

/** @hime5 portal.model.time-out.time-out */
export const TimeOut = Schema.Union([Instant, DateOnly]);

export type TimeOutValue = typeof TimeOut.Type;

/** @hime5 portal.time-out.start */
const START = 0;

/** @hime5 portal.time-out.minute-end */
const MINUTE_END = 16;

export const shownTime = (time: TimeOutValue): string => {
  if ("jst" in time) {
    return pipe(time.jst, Str.slice(START, MINUTE_END), Str.replace("T", " "));
  }
  return time.date;
};

export const sortKey = (time: TimeOutValue): string => {
  if ("utc" in time) {
    return time.utc;
  }
  return time.date;
};
