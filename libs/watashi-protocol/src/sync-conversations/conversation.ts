import { Schema } from "effect";

/** @hime5 watashi-protocol.conversation.conversations-path */
export const CONVERSATIONS_PATH = "/api/conversations";

/** @hime5 watashi-protocol.conversation.conversation-kinds */
export const CONVERSATION_KINDS = ["claude-code"] as const;

/** @hime5 watashi-protocol.conversation.conversation-sources */
export const CONVERSATION_SOURCES = ["claude-code-local", "claude-code-cloud"] as const;

/** @hime5 watashi-protocol.conversation.no-offset */
const NO_OFFSET = 0;

/** @hime5 watashi-protocol.conversation.offset-schema */
const Offset = Schema.FiniteFromString.check(
  Schema.isInt(),
  Schema.isGreaterThanOrEqualTo(NO_OFFSET),
);

/** @hime5 watashi-protocol.conversation.kind-schema */
const Kind = Schema.Literals(CONVERSATION_KINDS);

/** @hime5 watashi-protocol.conversation.file-query-schema */
export const FileQuery = Schema.Struct({
  kind: Kind,
  session: Schema.String.check(Schema.isPattern(/^[\w-]{1,128}$/u)),
  file: Schema.String.check(Schema.isPattern(/^(?:[\w-]{1,128}|subagents\/[\w.-]{1,160})$/u)),
});

/** @hime5 watashi-protocol.conversation.chunk-query-schema */
export const ChunkQuery = Schema.Struct({
  ...FileQuery.fields,
  start: Offset,
  end: Offset,
  redactions: Offset,
  cwd: Schema.String,
  source: Schema.Literals(CONVERSATION_SOURCES),
  remoteSession: Schema.String,
});

/** @hime5 watashi-protocol.conversation.committed-schema */
export const Committed = Schema.Struct({ committed: Schema.Int });

/** @hime5 watashi-protocol.conversation.conflict-schema */
export const Conflict = Schema.Struct({ expected: Schema.Int });

export type ConversationKind = typeof Kind.Type;

export type ConversationSource = (typeof CONVERSATION_SOURCES)[number];

export type FileParams = typeof FileQuery.Type;

export type ChunkParams = typeof ChunkQuery.Type;
