import { Schema } from "effect";

/** @hime5 watashi-mcp.conversation.conversation-tool-output.file-summary */
const FileSummary = Schema.Struct({
  file: Schema.String,
  bytes: Schema.Int,
  chunks: Schema.Int,
  redactions: Schema.Int,
});

/** @hime5 watashi-mcp.conversation.conversation-tool-output.utterance */
const Utterance = Schema.Struct({
  uuid: Schema.String,
  timestamp: Schema.String,
  text: Schema.String,
});

/** @hime5 watashi-mcp.conversation.conversation-tool-output.hit */
const Hit = Schema.Struct({
  sessionId: Schema.String,
  cursor: Schema.Int.annotate({ description: "Pass to conversation_read to start at this hit" }),
  timestamp: Schema.String,
  text: Schema.String,
  score: Schema.Int.annotate({ description: "How many of the words the utterance contains" }),
});

/** @hime5 watashi-mcp.conversation.conversation-tool-output.utterances */
const Utterances = Schema.Array(Utterance);

/** @hime5 watashi-mcp.conversation.conversation-tool-output.files */
const Files = Schema.Array(FileSummary);

/** @hime5 watashi-mcp.conversation.conversation-tool-output.hits */
const Hits = Schema.Array(Hit);

/** @hime5 watashi-mcp.conversation.conversation-tool-output.conversation-read-output */
export const ConversationReadOutput = Schema.Struct({
  sessionId: Schema.String,
  files: Files,
  cursor: Schema.Int,
  redactions: Schema.Int,
  utterances: Schema.optionalKey(Utterances),
  nextCursor: Schema.optionalKey(
    Schema.Int.annotate({ description: "Pass as cursor to read the next page" }),
  ),
});

/** @hime5 watashi-mcp.conversation.conversation-tool-output.conversation-search-output */
export const ConversationSearchOutput = Schema.Struct({
  total: Schema.Int,
  hits: Hits,
  scannedSessions: Schema.Int,
  limited: Schema.Boolean.annotate({
    description: "true when older sessions were not read; narrow from and to",
  }),
});
