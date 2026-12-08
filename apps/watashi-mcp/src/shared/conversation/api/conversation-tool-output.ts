import { Schema } from "effect";

const FileSummary = Schema.Struct({
  file: Schema.String,
  bytes: Schema.Int,
  chunks: Schema.Int,
  redactions: Schema.Int,
});

const Utterance = Schema.Struct({
  uuid: Schema.String,
  timestamp: Schema.String,
  text: Schema.String,
});

const Hit = Schema.Struct({
  sessionId: Schema.String,
  cursor: Schema.Int.annotate({ description: "Pass to conversation_read to start at this hit" }),
  timestamp: Schema.String,
  text: Schema.String,
  score: Schema.Int.annotate({ description: "How many of the words the utterance contains" }),
});

const Utterances = Schema.Array(Utterance);

const Files = Schema.Array(FileSummary);

const Hits = Schema.Array(Hit);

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

export const ConversationSearchOutput = Schema.Struct({
  total: Schema.Int,
  hits: Hits,
  scannedSessions: Schema.Int,
  limited: Schema.Boolean.annotate({
    description: "true when older sessions were not read; narrow from and to",
  }),
});
