import { Schema } from "effect";

import { BUCKETS, Time } from "#/life-record/life-body.ts";

/** @hime5 watashi-mcp.life-record.life-tool-input.text */
const Text = Schema.NonEmptyString;

/** @hime5 watashi-mcp.life-tool-input.max-name-length */
const MAX_NAME_LENGTH = 64;

/** @hime5 watashi-mcp.life-tool-input.day-time */
const DAY_TIME = "ISO 8601. A time without a zone is Asia/Tokyo";

/** @hime5 watashi-mcp.life-record.life-tool-input.life-recall-input */
export const LifeRecallInput = Schema.Struct({
  question: Text.annotate({
    description: "What to recall in the owner's words, or a ref such as life_event:12 to read one",
  }),
  from: Schema.optionalKey(Time.annotate({ description: DAY_TIME })),
  to: Schema.optionalKey(Time),
});

/** @hime5 watashi-mcp.life-record.life-tool-input.life-review-input */
export const LifeReviewInput = Schema.Struct({
  from: Schema.optionalKey(Time.annotate({ description: `${DAY_TIME}. Default: 7 days ago` })),
  to: Schema.optionalKey(Time.annotate({ description: "Default: today" })),
});

/** @hime5 watashi-mcp.life-record.life-tool-input.life-trend-input */
export const LifeTrendInput = Schema.Struct({
  metric: Text.check(Schema.isMaxLength(MAX_NAME_LENGTH)).annotate({
    description: "A metric or an event kind. An unknown name fails with the valid names",
  }),
  from: Time.annotate({ description: `${DAY_TIME}, inclusive like to` }),
  to: Time,
  bucket: Schema.optionalKey(
    Schema.Literals(BUCKETS).annotate({
      description: "Default none: one value for the period",
    }),
  ),
});

export type LifeRecallValue = typeof LifeRecallInput.Type;

export type LifeTrendValue = typeof LifeTrendInput.Type;
