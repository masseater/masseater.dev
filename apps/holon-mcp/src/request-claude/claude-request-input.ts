import { Schema } from "effect";

/** @hime5 holon-mcp.claude-request-input.max-text */
const MAX_TEXT = 65_536;

/** @hime5 holon-mcp.claude-request-input.max-request */
const MAX_REQUEST = 60_000;

/** @hime5 holon-mcp.claude-request-input.first-id */
const FIRST_ID = 1;

/** @hime5 holon-mcp.claude-request-input.before-first */
const BEFORE_FIRST = 0;

/** @hime5 holon-mcp.claude-request-input.slug */
const SLUG = /^[a-z0-9][a-z0-9-]{0,39}$/u;

/** @hime5 holon-mcp.claude-request-input.slug-schema */
const Slug = Schema.String.check(Schema.isPattern(SLUG));

/** @hime5 holon-mcp.claude-request-input.long-text */
const LongText = Schema.NonEmptyString.check(Schema.isMaxLength(MAX_TEXT));

/** @hime5 holon-mcp.claude-request-input.request-text */
const RequestText = Schema.NonEmptyString.check(Schema.isMaxLength(MAX_REQUEST));

/** @hime5 holon-mcp.claude-request-input.max-from */
const MAX_FROM = 1000;

/** @hime5 holon-mcp.claude-request-input.declared-from */
const DeclaredFrom = Schema.NonEmptyString.check(Schema.isMaxLength(MAX_FROM));

/** @hime5 holon-mcp.claude-request-input.request-id */
const RequestId = Schema.Int.check(Schema.isGreaterThanOrEqualTo(FIRST_ID));

const isHttpsUrl = (value: string): boolean =>
  URL.canParse(value) && new URL(value).protocol === "https:";

/** @hime5 holon-mcp.claude-request-input.thread-url */
const ThreadUrl = Schema.String.check(
  Schema.makeFilter<string>((value) => isHttpsUrl(value) || "not an https URL"),
);

/** @hime5 holon-mcp.claude-request-input.after */
const After = Schema.Int.check(Schema.isGreaterThanOrEqualTo(BEFORE_FIRST));

/** @hime5 holon-mcp.claude-request-input.project */
const Project = Slug.annotate({
  description:
    "The claude.ai project whose receiver routine was registered under this name. Omit for the project registered without a name",
});

/** @hime5 holon-mcp.claude-request-input.send-input */
export const SendInput = Schema.Struct({
  text: RequestText.annotate({
    description: "Read as the request as is. Read the reply with list_claude_replies",
  }),
  from: DeclaredFrom.annotate({
    description:
      "Who you are, for the receiver: your claude.ai project and thread URL, or your app, script or session",
  }),
  project: Schema.optionalKey(Project),
});

/** @hime5 holon-mcp.claude-request-input.take-input */
export const TakeInput = Schema.Struct({ project: Schema.optionalKey(Project) });

/** @hime5 holon-mcp.claude-request-input.reply-input */
export const ReplyInput = Schema.Struct({
  id: RequestId,
  reply: LongText.annotate({ description: "The result, URLs of what you made, or questions" }),
  threadUrl: Schema.optionalKey(ThreadUrl.annotate({ description: "The URL of your thread" })),
});

/** @hime5 holon-mcp.claude-request-input.list-input */
export const ListInput = Schema.Struct({
  after: Schema.optionalKey(
    After.annotate({
      description: "Omit for the newest 50; otherwise the 50 after this id, oldest first",
    }),
  ),
  schedule: Schema.optionalKey(Slug.annotate({ description: "Only this schedule's runs" })),
});

/** @hime5 holon-mcp.claude-request-input.unregister-input */
export const UnregisterInput = Schema.Struct({ project: Schema.optionalKey(Project) });

/** @hime5 holon-mcp.claude-request-input.routine-input */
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
