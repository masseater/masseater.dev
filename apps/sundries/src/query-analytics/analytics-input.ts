import { Schema, String as Str } from "effect";

/** @hime5 sundries.analytics-input.default-days */
export const DEFAULT_DAYS = 7;

/** @hime5 sundries.analytics-input.min-days */
const MIN_DAYS = 1;

/** @hime5 sundries.analytics-input.max-days */
const MAX_DAYS = 30;

/** @hime5 sundries.analytics-input.path */
const Path = Schema.String.check(Schema.makeFilter(Str.startsWith("/"))).annotate({
  description:
    "Such as /satsuei-lab/. Adds daily, referrer and country breakdowns. Omit for per-path totals, which are sampled",
});

/** @hime5 sundries.analytics-input.day-range */
const DayRange = Schema.isBetween({ minimum: MIN_DAYS, maximum: MAX_DAYS });

/** @hime5 sundries.analytics-input.days */
const Days = Schema.Int.check(DayRange).annotate({
  description: `Default ${DEFAULT_DAYS}`,
});

/** @hime5 sundries.analytics-input.analytics-input */
export const AnalyticsInput = Schema.Struct({
  path: Schema.optionalKey(Path),
  days: Schema.optionalKey(Days),
});
