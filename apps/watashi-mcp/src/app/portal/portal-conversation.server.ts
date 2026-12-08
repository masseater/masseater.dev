import { Effect, Option } from "effect";

import type { ToolFailure } from "#/shared/api/index.ts";
import { listSessions, readConversation } from "#/shared/conversation/index.server.ts";
import type { ConversationObjects } from "#/shared/conversation/index.server.ts";
import { ReadInput, listRequestOf, readRequestOf } from "#/shared/conversation/index.ts";
import type { Input } from "#/shared/conversation/index.ts";
import type { Database } from "#/shared/db/index.server.ts";

import { decoded } from "./portal-decode.ts";

const conversationOf = (
  value: Input,
): Effect.Effect<unknown, ToolFailure, Database | ConversationObjects> =>
  Option.match(Option.fromUndefinedOr(value.sessionId), {
    onNone: () => listSessions(listRequestOf(value)).pipe(Effect.map((sessions) => ({ sessions }))),
    onSome: (sessionId) => readConversation(readRequestOf({ input: value, sessionId })),
  });

export const conversationRead = (
  input: unknown,
): Effect.Effect<unknown, ToolFailure, Database | ConversationObjects> =>
  decoded(ReadInput)(input).pipe(Effect.flatMap(conversationOf));
