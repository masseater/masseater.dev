import { Schema } from "effect";

/** @hime5 holon-mcp.claude-request-output.nullable */
const Nullable = Schema.NullOr(Schema.Int);

/** @hime5 holon-mcp.claude-request-output.nullable-text */
const NullableText = Schema.NullOr(Schema.String);

/** @hime5 holon-mcp.claude-request-output.request-output */
const RequestOutput = Schema.Struct({
  id: Schema.Int,
  text: Schema.String,
  sender: Schema.String.annotate({
    description:
      "Verified: the Cloudflare Access email or service token, or the internal sender such as schedule",
  }),
  client: NullableText.annotate({
    description: "The MCP client name the portal forwarded, as the client declared it",
  }),
  declaredFrom: NullableText.annotate({
    description: "Who the sender said they are in send_to_claude, unverified",
  }),
  createdAt: Schema.Int,
  takenAt: Nullable,
  threadUrl: NullableText,
  reply: NullableText,
  repliedAt: Nullable,
  project: NullableText,
  scheduleId: NullableText,
  slot: Nullable,
});

/** @hime5 holon-mcp.claude-request-output.requests */
const Requests = Schema.Array(RequestOutput);

/** @hime5 holon-mcp.claude-request-output.send-output */
export const SendOutput = Schema.Struct({
  id: Schema.Int.annotate({ description: "Find the reply with list_claude_replies" }),
  woke: Schema.String.annotate({
    description:
      "fired: the project's routine started. waiting: a routine started earlier has not taken its requests yet and takes this one too. Otherwise a routine takes it later",
  }),
});

/** @hime5 holon-mcp.claude-request-output.replies-output */
export const RepliesOutput = Schema.Struct({ requests: Requests });

/** @hime5 holon-mcp.claude-request-output.taken-output */
export const TakenOutput = Schema.Struct({ requests: Requests });

/** @hime5 holon-mcp.claude-request-output.reply-output */
export const ReplyOutput = Schema.Struct({ id: Schema.Int, replied: Schema.Boolean });

/** @hime5 holon-mcp.claude-request-output.routine-output */
export const RoutineOutput = Schema.Struct({ registered: Schema.Boolean });

/** @hime5 holon-mcp.claude-request-output.unregister-output */
export const UnregisterOutput = Schema.Struct({ removed: Schema.Boolean });
