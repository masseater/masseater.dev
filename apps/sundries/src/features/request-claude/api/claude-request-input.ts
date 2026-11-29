import { Predicate, Schema } from "effect";

import { ScheduleId, Slug } from "#/shared/config/index.ts";

const MAX_TEXT = 65_536;
const MAX_REQUEST = 60_000;
const FIRST_ID = 1;
const BEFORE_FIRST = 0;
const HTTPS = /^https:\/\//u;

const LongText = Schema.NonEmptyString.check(Schema.isMaxLength(MAX_TEXT));

const RequestText = Schema.NonEmptyString.check(Schema.isMaxLength(MAX_REQUEST));

const RequestId = Schema.Int.check(Schema.isGreaterThanOrEqualTo(FIRST_ID));

const ThreadUrl = Schema.String.check(Schema.isPattern(HTTPS));

const After = Schema.Int.check(Schema.isGreaterThanOrEqualTo(BEFORE_FIRST));

const Project = Slug.annotate({
  description:
    "The claude.ai project whose receiver routine was registered under this name. Omit for the project registered without a name",
});

const exactlyOne = ({ text, schedule }: Readonly<{ text?: string; schedule?: string }>): boolean =>
  Predicate.isUndefined(text) !== Predicate.isUndefined(schedule);

export const SendInput = Schema.Struct({
  text: Schema.optionalKey(
    RequestText.annotate({
      description: "Read as the request as is. Read the reply with list_claude_replies",
    }),
  ),
  schedule: Schema.optionalKey(
    ScheduleId.annotate({ description: "Run this schedule now instead of sending text" }),
  ),
  project: Schema.optionalKey(Project),
}).check(
  Schema.makeFilter((input) => exactlyOne(input) || "give exactly one of text and schedule"),
);

export const TakeInput = Schema.Struct({ project: Schema.optionalKey(Project) });

export const ReplyInput = Schema.Struct({
  id: RequestId,
  reply: LongText.annotate({ description: "The result, URLs of what you made, or questions" }),
  threadUrl: Schema.optionalKey(ThreadUrl.annotate({ description: "The URL of your thread" })),
});

export const ListInput = Schema.Struct({
  after: Schema.optionalKey(
    After.annotate({
      description: "Omit for the newest 50; otherwise the 50 after this id, oldest first",
    }),
  ),
  schedule: Schema.optionalKey(ScheduleId.annotate({ description: "Only this schedule's runs" })),
});

export const RoutineInput = Schema.Struct({
  triggerId: Schema.NonEmptyString.annotate({
    description:
      "The project routine's trig_ id. It starts a thread whose payload is the request text",
  }),
  token: Schema.NonEmptyString.annotate({
    description: "The routine's API trigger token, sk-ant-oat01-",
  }),
  project: Schema.optionalKey(Project),
});

export const ListSchedulesInput = Schema.Struct({});
