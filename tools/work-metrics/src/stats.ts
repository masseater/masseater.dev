import { Array as Arr, Number as Num, Option, pipe } from "effect";

/** @hime5 work-metrics.stats.percent */
const PERCENT = 100;

/** @hime5 work-metrics.stats.lowest-index */
const LOWEST_INDEX = 0;

/** @hime5 work-metrics.stats.nothing */
const NOTHING = 0;

/** @hime5 work-metrics.stats.rank-offset */
const RANK_OFFSET = 1;

/** @hime5 work-metrics.stats.median */
export const MEDIAN = 50;

/** @hime5 work-metrics.stats.tail */
export const TAIL = 90;

/** @hime5 work-metrics.stats.maximum */
export const MAXIMUM = PERCENT;

export const percentile =
  (rank: number) =>
  (values: readonly number[]): Option.Option<number> => {
    const sorted = Arr.sort(values, Num.Order);
    const index = Math.ceil((rank / PERCENT) * sorted.length) - RANK_OFFSET;
    return Arr.get(sorted, Math.max(index, LOWEST_INDEX));
  };

export const shareOf =
  (whole: number) =>
  (part: number): number =>
    pipe(
      Option.liftPredicate(whole, (value) => value > NOTHING),
      Option.match({ onNone: () => NOTHING, onSome: (value) => (part / value) * PERCENT }),
    );
