import { Effect } from "effect";

import { Database, atomic } from "#/db/index.server.ts";
import type { WriteFailure } from "#/db/index.server.ts";
import { conversationChunk, conversationSession } from "#/db/index.ts";
import type { ConversationChunk, ConversationSession } from "#/db/index.ts";

/** @hime5 watashi-mcp.conversation.conversation-writer.chunk-record */
export type ChunkRecord = ConversationChunk &
  Pick<ConversationSession, "cwd" | "source" | "remoteSession">;

export const appendChunk = Effect.fn(function* appendChunk({
  cwd,
  source,
  remoteSession,
  ...chunk
}: ChunkRecord): Effect.fn.Return<void, WriteFailure, Database> {
  const { db } = yield* Database;
  yield* atomic([
    db
      .insert(conversationSession)
      .values({
        kind: chunk.kind,
        sessionId: chunk.sessionId,
        cwd,
        source,
        remoteSession,
        firstAt: chunk.at,
        lastAt: chunk.at,
      })
      .onConflictDoUpdate({
        target: [conversationSession.kind, conversationSession.sessionId],
        set: { cwd, source, remoteSession, lastAt: chunk.at },
      }),
    db.insert(conversationChunk).values(chunk),
  ]);
});
