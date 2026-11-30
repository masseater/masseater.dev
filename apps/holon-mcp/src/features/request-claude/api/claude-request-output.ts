import { Schema } from "effect";

const Nullable = Schema.NullOr(Schema.Int);

const NullableText = Schema.NullOr(Schema.String);

const RequestOutput = Schema.Struct({
  id: Schema.Int,
  text: Schema.String,
  sender: Schema.String,
  createdAt: Schema.Int,
  takenAt: Nullable,
  threadUrl: NullableText,
  reply: NullableText,
  repliedAt: Nullable,
  project: NullableText,
  scheduleId: NullableText,
  slot: Nullable,
});

const Requests = Schema.Array(RequestOutput);

export const SendOutput = Schema.Struct({
  id: Schema.Int.annotate({ description: "Find the reply with list_claude_replies" }),
  woke: Schema.String.annotate({
    description:
      "fired: the project's routine started. waiting: a routine started earlier has not taken its requests yet and takes this one too. Otherwise a routine takes it later",
  }),
});

export const RepliesOutput = Schema.Struct({ requests: Requests });

export const TakenOutput = Schema.Struct({ requests: Requests });

export const ReplyOutput = Schema.Struct({ id: Schema.Int, replied: Schema.Boolean });

export const RoutineOutput = Schema.Struct({ registered: Schema.Boolean });
