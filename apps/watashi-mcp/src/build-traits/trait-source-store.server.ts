import { and, asc, eq, gt, lt, or } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import { Option } from "effect";
import type { Effect } from "effect";

import type { Database } from "#/db/index.server.ts";
import { query } from "#/db/index.server.ts";
import { conversationChunk, lifeRecord, memory, READ_RECORD } from "#/db/index.ts";
import type { ConversationChunk, LifeRow, Memory, StorageFailed } from "#/db/index.ts";
import { SELF } from "#/life-record/index.ts";
import type { ChunkPositionValue, RowPositionValue } from "#/trait/index.ts";

export type Window<Position> = Readonly<{ position: Position; before: string }>;

/** @hime5 watashi-mcp.trait-source-store.server.row-page */
const ROW_PAGE = 100;

/** @hime5 watashi-mcp.trait-source-store.server.chunk-page */
const CHUNK_PAGE = 16;

const memoryAfter = ({ at, id }: RowPositionValue): Option.Option<SQL> => {
  const sameTime = and(eq(memory.updatedAt, at), gt(memory.id, id));
  return Option.fromUndefinedOr(or(gt(memory.updatedAt, at), sameTime));
};

const lifeAfterPosition = ({ at, id }: RowPositionValue): Option.Option<SQL> => {
  const sameTime = and(eq(lifeRecord.updatedAt, at), gt(lifeRecord.id, id));
  return Option.fromUndefinedOr(or(gt(lifeRecord.updatedAt, at), sameTime));
};

const chunkAfter = ({ at, sessionId, file, start }: ChunkPositionValue): Option.Option<SQL> => {
  const laterStart = gt(conversationChunk.start, start);
  const laterFile = or(
    gt(conversationChunk.file, file),
    and(eq(conversationChunk.file, file), laterStart),
  );
  const laterSession = or(
    gt(conversationChunk.sessionId, sessionId),
    and(eq(conversationChunk.sessionId, sessionId), laterFile),
  );
  const sameTime = and(eq(conversationChunk.at, at), laterSession);
  return Option.fromUndefinedOr(or(gt(conversationChunk.at, at), sameTime));
};

export const memoriesAfter = ({
  position,
  before,
}: Window<RowPositionValue>): Effect.Effect<readonly Memory[], StorageFailed, Database> => {
  const after = Option.toArray(memoryAfter(position));
  return query((db) =>
    db
      .select()
      .from(memory)
      .where(and(...after, lt(memory.updatedAt, before)))
      .orderBy(asc(memory.updatedAt), asc(memory.id))
      .limit(ROW_PAGE),
  );
};

/** @hime5 watashi-mcp.trait-source-store.server.trait-bearing */
const traitBearing = or(
  eq(lifeRecord.record, READ_RECORD.ownerReflection),
  and(eq(lifeRecord.record, READ_RECORD.profileFact), eq(lifeRecord.about, SELF)),
);

export const lifeAfter = ({
  position,
  before,
}: Window<RowPositionValue>): Effect.Effect<readonly LifeRow[], StorageFailed, Database> => {
  const after = Option.toArray(lifeAfterPosition(position));
  return query((db) =>
    db
      .select()
      .from(lifeRecord)
      .where(and(traitBearing, ...after, lt(lifeRecord.updatedAt, before)))
      .orderBy(asc(lifeRecord.updatedAt), asc(lifeRecord.id))
      .limit(ROW_PAGE),
  );
};

export const chunksAfter = ({
  position,
  before,
}: Window<ChunkPositionValue>): Effect.Effect<
  readonly ConversationChunk[],
  StorageFailed,
  Database
> => {
  const after = Option.toArray(chunkAfter(position));
  return query((db) =>
    db
      .select()
      .from(conversationChunk)
      .where(and(...after, lt(conversationChunk.at, before)))
      .orderBy(
        asc(conversationChunk.at),
        asc(conversationChunk.sessionId),
        asc(conversationChunk.file),
        asc(conversationChunk.start),
      )
      .limit(CHUNK_PAGE),
  );
};
