import { CONVERSATION_KINDS } from "@masseater.dev/watashi-protocol";
import { Schema } from "effect";

import type { ConversationKind } from "#/db/index.ts";

/** @hime5 watashi-mcp.conversation-input.default-session-limit */
const DEFAULT_SESSION_LIMIT = 20;

/** @hime5 watashi-mcp.conversation-input.max-session-limit */
const MAX_SESSION_LIMIT = 100;

/** @hime5 watashi-mcp.conversation-input.min-session-limit */
const MIN_SESSION_LIMIT = 1;

/** @hime5 watashi-mcp.conversation-input.default-max-bytes */
const DEFAULT_MAX_BYTES = 200_000;

/** @hime5 watashi-mcp.conversation-input.min-max-bytes */
const MIN_MAX_BYTES = 1000;

/** @hime5 watashi-mcp.conversation-input.max-max-bytes */
const MAX_MAX_BYTES = 2_000_000;

/** @hime5 watashi-mcp.conversation-input.first-offset */
const FIRST_OFFSET = 0;

/** @hime5 watashi-mcp.conversation.conversation-input.kind */
const Kind = Schema.Literals(CONVERSATION_KINDS).annotate({
  description: "Default claude-code",
});

/** @hime5 watashi-mcp.conversation.conversation-input.session-id */
const SessionId = Schema.String.annotate({
  description: "Omit to list recent sessions",
});

/** @hime5 watashi-mcp.conversation.conversation-input.file */
const File = Schema.String.annotate({
  description: "Default: the main transcript. Subagents: subagents/agent-<id>",
});

/** @hime5 watashi-mcp.conversation-input.non-negative */
const NonNegative = Schema.isGreaterThanOrEqualTo(FIRST_OFFSET);

/** @hime5 watashi-mcp.conversation.conversation-input.cursor */
const Cursor = Schema.Int.check(NonNegative).annotate({
  description: "nextCursor from the previous call",
});

/** @hime5 watashi-mcp.conversation-input.byte-range */
const ByteRange = Schema.isBetween({ minimum: MIN_MAX_BYTES, maximum: MAX_MAX_BYTES });

/** @hime5 watashi-mcp.conversation.conversation-input.max-bytes */
const MaxBytes = Schema.Int.check(ByteRange).annotate({
  description: `Default ${DEFAULT_MAX_BYTES}`,
});

/** @hime5 watashi-mcp.conversation-input.session-range */
const SessionRange = Schema.isBetween({ minimum: MIN_SESSION_LIMIT, maximum: MAX_SESSION_LIMIT });

/** @hime5 watashi-mcp.conversation.conversation-input.limit */
const Limit = Schema.Int.check(SessionRange).annotate({
  description: `Default ${DEFAULT_SESSION_LIMIT}`,
});

/** @hime5 watashi-mcp.conversation-input.views-by-name */
const CONVERSATION_VIEW = {
  raw: "raw",
  owner: "owner",
} as const;

const VIEWS = [CONVERSATION_VIEW.raw, CONVERSATION_VIEW.owner] as const;

const ViewSchema = Schema.Literals(VIEWS).annotate({
  description: "raw (default): the JSONL as text. owner: only the owner's utterances",
});

/** @hime5 watashi-mcp.conversation.conversation-input.read-input */
export const ReadInput = Schema.Struct({
  kind: Schema.optionalKey(Kind),
  sessionId: Schema.optionalKey(SessionId),
  file: Schema.optionalKey(File),
  cursor: Schema.optionalKey(Cursor),
  maxBytes: Schema.optionalKey(MaxBytes),
  limit: Schema.optionalKey(Limit),
  view: Schema.optionalKey(ViewSchema),
});

/** @hime5 watashi-mcp.conversation.conversation-input.day */
const Day = Schema.String.check(Schema.isPattern(/^\d{4}-\d{2}-\d{2}$/u));

/** @hime5 watashi-mcp.conversation.conversation-input.conversation-read-tool-input */
export const ConversationReadToolInput = Schema.Struct({
  sessionId: Schema.NonEmptyString.annotate({ description: "From conversation_search" }),
  cursor: Schema.optionalKey(Cursor),
});

/** @hime5 watashi-mcp.conversation.conversation-input.conversation-search-input */
export const ConversationSearchInput = Schema.Struct({
  question: Schema.NonEmptyString.annotate({
    description: "Words the owner said, separated by spaces",
  }),
  from: Schema.optionalKey(Day.annotate({ description: "YYYY-MM-DD, UTC" })),
  to: Schema.optionalKey(Day),
});

export type ConversationReadToolValue = typeof ConversationReadToolInput.Type;

export type Input = typeof ReadInput.Type;

/** @hime5 watashi-mcp.conversation.conversation-input.read-request */
export type ReadRequest = Readonly<{
  kind: ConversationKind;
  sessionId: string;
  file: string;
  cursor: number;
  maxBytes: number;
  view: View;
}>;

export type View = typeof ViewSchema.Type;

/** @hime5 watashi-mcp.conversation.conversation-input.list-request */
export type ListRequest = Readonly<{ kind: ConversationKind; limit: number }>;

/** @hime5 watashi-mcp.conversation-input.default-kind */
const DEFAULT_KIND: ConversationKind = "claude-code";

export const listRequestOf = (input: Input): ListRequest => ({
  kind: input.kind ?? DEFAULT_KIND,
  limit: input.limit ?? DEFAULT_SESSION_LIMIT,
});

export const ownerRequestOf = (input: ConversationReadToolValue): ReadRequest => ({
  kind: DEFAULT_KIND,
  sessionId: input.sessionId,
  file: input.sessionId,
  cursor: input.cursor ?? FIRST_OFFSET,
  maxBytes: DEFAULT_MAX_BYTES,
  view: CONVERSATION_VIEW.owner,
});

export const readRequestOf = (
  request: Readonly<{ input: Input; sessionId: string }>,
): ReadRequest => ({
  kind: request.input.kind ?? DEFAULT_KIND,
  sessionId: request.sessionId,
  file: request.input.file ?? request.sessionId,
  cursor: request.input.cursor ?? FIRST_OFFSET,
  maxBytes: request.input.maxBytes ?? DEFAULT_MAX_BYTES,
  view: request.input.view ?? CONVERSATION_VIEW.raw,
});
