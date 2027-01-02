import { Array as Arr, Number as Num, Option, String as Str, pipe } from "effect";

/** @hime5 portal.months.span */
const SPAN = 60;

/** @hime5 portal.months.year-end */
const YEAR_END = 4;

/** @hime5 portal.months.month-start */
const MONTH_START = 5;

/** @hime5 portal.months.month-end */
const MONTH_END = 7;

/** @hime5 portal.months.months-per-year */
const MONTHS_PER_YEAR = 12;

/** @hime5 portal.months.pad */
const PAD = 2;

/** @hime5 portal.months.january */
const JANUARY = 1;

/** @hime5 portal.months.latest-month-count */
const LATEST_MONTH_COUNT = 1;

/** @hime5 portal.months.year-start */
const YEAR_START = 0;

const numberAt = ({
  end,
  start,
  text,
}: Readonly<{ end: number; start: number; text: string }>): number =>
  pipe(
    Str.slice(start, end)(text),
    Num.parse,
    Option.getOrElse(() => JANUARY),
  );

const monthText = (index: number): string => {
  const year = Math.floor(index / MONTHS_PER_YEAR);
  const month = (index % MONTHS_PER_YEAR) + JANUARY;
  return `${String(year)}-${Str.padStart(PAD, "0")(String(month))}`;
};

export const recentMonths = (asOf: string): readonly string[] => {
  const latest =
    numberAt({ text: asOf, start: YEAR_START, end: YEAR_END }) * MONTHS_PER_YEAR +
    numberAt({ text: asOf, start: MONTH_START, end: MONTH_END }) -
    JANUARY;
  return pipe(
    Arr.range(latest - SPAN + LATEST_MONTH_COUNT, latest),
    Arr.reverse,
    Arr.map(monthText),
  );
};
