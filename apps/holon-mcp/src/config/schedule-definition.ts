import { Cron, DateTime, Option, Result, Schema } from "effect";

/** @hime5 holon-mcp.schedule-definition.slug */
const SLUG = /^[a-z0-9][a-z0-9-]{0,39}$/u;

/** @hime5 holon-mcp.schedule-definition.max-name */
const MAX_NAME = 80;

/** @hime5 holon-mcp.schedule-definition.max-description */
const MAX_DESCRIPTION = 500;

/** @hime5 holon-mcp.schedule-definition.max-prompt */
const MAX_PROMPT = 10_000;

/** @hime5 holon-mcp.schedule-definition.jst */
export const JST = "Asia/Tokyo";

export const Slug = Schema.String.check(Schema.isPattern(SLUG));

export const ScheduleId = Slug.annotate({ description: "The schedule's id, a lowercase slug" });

const CronText = Schema.NonEmptyString.check(
  Schema.makeFilter<string>(
    (cron) => Result.isSuccess(Cron.parse(cron)) || "not a cron expression",
  ),
);

const TimeZone = Schema.NonEmptyString.check(
  Schema.makeFilter<string>(
    (zone) => Option.isSome(DateTime.zoneMakeNamed(zone)) || "not an IANA time zone",
  ),
);

export const ScheduleFields = Schema.Struct({
  id: ScheduleId,
  name: Schema.NonEmptyString.check(Schema.isMaxLength(MAX_NAME)),
  description: Schema.String.check(Schema.isMaxLength(MAX_DESCRIPTION)),
  cron: CronText,
  timezone: TimeZone,
  project: Schema.optionalKey(Slug),
  model: Schema.optionalKey(Schema.NonEmptyString),
  prompt: Schema.NonEmptyString.check(Schema.isMaxLength(MAX_PROMPT)),
});

export type ScheduleDefinition = typeof ScheduleFields.Type;
