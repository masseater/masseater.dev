import { Array as Arr, DateTime, Option, Order, String as Str, pipe } from "effect";

import type { RankingSearch } from "#/config/index.ts";

import type { PeriodValue } from "./search.ts";

/** @hime5 nimado.period.window */
export interface Window {
  readonly start: string;
  readonly end: string;
}

/** @hime5 nimado.period.input */
export type Input = Readonly<{ search: RankingSearch; dates: readonly string[] }>;

/** @hime5 nimado.period.date-start */
const DATE_START = 0;

/** @hime5 nimado.period.date-length */
const DATE_LENGTH = 10;

/** @hime5 nimado.period.one */
const ONE = 1;

/** @hime5 nimado.period.seven */
const SEVEN = 7;

/** @hime5 nimado.period.thirty */
const THIRTY = 30;

const isoDate = (time: DateTime.Utc): string =>
  pipe(time, DateTime.formatIso, Str.slice(DATE_START, DATE_LENGTH));

const daysBefore = ({
  date,
  days,
}: Readonly<{ date: string; days: number }>): Option.Option<string> =>
  pipe(
    DateTime.make(date),
    Option.map((time) => time.pipe(DateTime.subtract({ days }), isoDate)),
  );

const latest = (dates: readonly string[]): Option.Option<string> =>
  Arr.match(dates, {
    onEmpty: () => Option.none(),
    onNonEmpty: (all) => Option.some(Arr.max(all, Order.String)),
  });

const preset =
  (days: number) =>
  ({ dates }: Input): Option.Option<Window> =>
    pipe(
      latest(dates),
      Option.flatMap((end) =>
        pipe(
          daysBefore({ date: end, days }),
          Option.map((start) => ({ start, end })),
        ),
      ),
    );

const earliest = (dates: readonly string[]): Option.Option<string> =>
  Arr.match(dates, {
    onEmpty: () => Option.none(),
    onNonEmpty: (all) => Option.some(Arr.min(all, Order.String)),
  });

/** @hime5 nimado.period.no-date */
const NO_DATE = "";

const orElse = (chosen: string | undefined, fallback: Option.Option<string>): string =>
  pipe(
    Option.fromNullishOr(chosen),
    Option.orElse(() => fallback),
    Option.getOrElse(() => NO_DATE),
  );

export const customRange = ({ search, dates }: Input): Window => ({
  start: orElse(search.from, earliest(dates)),
  end: orElse(search.to, latest(dates)),
});

const custom = (input: Input): Option.Option<Window> =>
  Option.liftPredicate(customRange(input), ({ start, end }) =>
    Order.isLessThan(Order.String)(start, end),
  );

/** @hime5 nimado.period.periods */
const PERIODS: Readonly<Record<PeriodValue, (input: Input) => Option.Option<Window>>> = {
  all: () => Option.none(),
  "1": preset(ONE),
  "7": preset(SEVEN),
  "30": preset(THIRTY),
  custom,
};

export const windowOf = (input: Input): Option.Option<Window> =>
  PERIODS[input.search.period](input);

export const covers = ({
  window,
  dates,
}: Readonly<{ window: Window; dates: readonly string[] }>): boolean =>
  Arr.contains(dates, window.start) && Arr.contains(dates, window.end);
