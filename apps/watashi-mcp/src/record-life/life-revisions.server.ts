import { Effect, Schema, pipe } from "effect";

import type { StoreFailure } from "#/api/index.ts";
import type { Database, HistoryEntry } from "#/db/index.server.ts";
import { listHistory } from "#/db/index.server.ts";
import { findRecord, Snapshot } from "#/life-record/index.server.ts";
import type { IdKey, SnapshotValue } from "#/life-record/index.server.ts";
import { lifeKeyOf, timesOut, timeOut } from "#/life-record/index.ts";
import type { Body, TimeOut } from "#/life-record/index.ts";

/** @hime5 watashi-mcp.life-revisions.server.history-limit */
const HISTORY_LIMIT = 100;

/** @hime5 watashi-mcp.record-life.life-revisions.life-revision */
export type LifeRevision = Omit<SnapshotValue, "body"> &
  Pick<HistoryEntry, "rev" | "op" | "actor"> &
  Readonly<{ at: TimeOut; body: Body }>;

/** @hime5 watashi-mcp.record-life.life-revisions.revision-history */
export type RevisionHistory = Readonly<{ ref: string; revisions: readonly LifeRevision[] }>;

const decodeSnapshot = Schema.decodeUnknownEffect(Snapshot);

const revisionOf =
  ({ record }: IdKey) =>
  (entry: HistoryEntry): Effect.Effect<LifeRevision> =>
    decodeSnapshot(entry.body).pipe(
      Effect.orDie,
      Effect.map((snapshot) => ({
        rev: entry.rev,
        op: entry.op,
        actor: entry.actor,
        at: timeOut(entry.at),
        source: snapshot.source,
        body: timesOut(record)(snapshot.body),
        retractedAt: snapshot.retractedAt,
        retractReason: snapshot.retractReason,
      })),
    );

const revisionsOf = (
  key: IdKey,
): Effect.Effect<readonly LifeRevision[], StoreFailure, Database> => {
  const toRevisions = (
    entries: readonly HistoryEntry[],
  ): Effect.Effect<readonly LifeRevision[], never, Database> =>
    Effect.forEach(entries, revisionOf(key), { concurrency: 1 });
  return findRecord(key).pipe(
    Effect.andThen(listHistory({ entity: key.record, id: key.id, limit: HISTORY_LIMIT })),
    Effect.flatMap(toRevisions),
  );
};

export const lifeRevisionList = (
  ref: string,
): Effect.Effect<readonly LifeRevision[], StoreFailure, Database> =>
  pipe(lifeKeyOf(ref), Effect.flatMap(revisionsOf));

export const lifeRevisions = (
  ref: string,
): Effect.Effect<RevisionHistory, StoreFailure, Database> =>
  lifeRevisionList(ref).pipe(Effect.map((revisions) => ({ ref, revisions })));
