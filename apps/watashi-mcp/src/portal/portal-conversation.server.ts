import { Effect, Option } from "effect";

import type { ToolFailure } from "#/api/index.ts";
import { listSessions, readConversation } from "#/conversation/index.server.ts";
import type { ConversationObjects } from "#/conversation/index.server.ts";
import { ReadInput, listRequestOf, readRequestOf } from "#/conversation/index.ts";
import type { Input } from "#/conversation/index.ts";
import type { Database } from "#/db/index.server.ts";

import { decoded } from "./portal-decode.ts";

/** @hime5 watashi-mcp.portal.portal-conversation.session-list */
type SessionList = Readonly<{ sessions: Effect.Success<ReturnType<typeof listSessions>> }>;

/** @hime5 watashi-mcp.portal.portal-conversation.conversation-answer */
type ConversationAnswer = SessionList | Effect.Success<ReturnType<typeof readConversation>>;

const conversationOf = (
  value: Input,
): Effect.Effect<ConversationAnswer, ToolFailure, Database | ConversationObjects> =>
  Option.match(Option.fromUndefinedOr(value.sessionId), {
    onNone: () => listSessions(listRequestOf(value)).pipe(Effect.map((sessions) => ({ sessions }))),
    onSome: (sessionId) => readConversation(readRequestOf({ input: value, sessionId })),
  });

export const conversationRead = (
  input: unknown,
): Effect.Effect<ConversationAnswer, ToolFailure, Database | ConversationObjects> =>
  decoded(ReadInput)(input).pipe(Effect.flatMap(conversationOf));
