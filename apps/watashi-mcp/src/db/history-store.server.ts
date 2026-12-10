import { and, desc, eq } from "drizzle-orm";
import { Effect, Schema } from "effect";

import type { Database } from "#/db/index.server.ts";

import { RevisionNotFound } from "./revision-not-found.ts";
import { revision } from "./revision.table.ts";
import type { Revision, RevisionEntity } from "./revision.table.ts";
import type { StorageFailed } from "./storage-failed.ts";
import { firstRow, query } from "./storage.server.ts";

/** @hime5 watashi-mcp.db.history-store.record-ref */
export type RecordRef = Readonly<{ entity: RevisionEntity; id: number }>;

/** @hime5 watashi-mcp.db.history-store.history-query */
export type HistoryQuery = RecordRef & Readonly<{ limit: number }>;

/** @hime5 watashi-mcp.db.history-store.revision-ref */
export type RevisionRef = RecordRef & Readonly<{ rev: number }>;

/** @hime5 watashi-mcp.db.history-store.history-entry */
export type HistoryEntry = Omit<Revision, "body"> & Readonly<{ body: unknown }>;

const decodeJson = Schema.decodeUnknownEffect(Schema.fromJsonString(Schema.Unknown));

const entryOf = ({ body, ...row }: Revision): Effect.Effect<HistoryEntry> =>
  decodeJson(body).pipe(
    Effect.orDie,
    Effect.map((decoded) => ({ ...row, body: decoded })),
  );

export const listHistory = ({
  entity,
  id,
  limit,
}: HistoryQuery): Effect.Effect<readonly HistoryEntry[], StorageFailed, Database> => {
  const ofRecord = and(eq(revision.entity, entity), eq(revision.entityId, String(id)));
  return query((db) =>
    db.select().from(revision).where(ofRecord).orderBy(desc(revision.rev)).limit(limit),
  ).pipe(Effect.flatMap((items) => Effect.forEach(items, entryOf, { concurrency: 1 })));
};

export const findRevision = ({
  entity,
  id,
  rev,
}: RevisionRef): Effect.Effect<Revision, RevisionNotFound | StorageFailed, Database> => {
  const entityId = String(id);
  const ofRevision = and(
    eq(revision.entity, entity),
    eq(revision.entityId, entityId),
    eq(revision.rev, rev),
  );
  return query((db) => db.select().from(revision).where(ofRevision)).pipe(
    Effect.flatMap(firstRow(() => RevisionNotFound.make({ entity, entityId, rev }))),
  );
};
