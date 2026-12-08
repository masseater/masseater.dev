import { Effect, Schema, pipe } from "effect";

import type { StoreFailure } from "#/shared/api/index.ts";
import type { Database, HistoryEntry } from "#/shared/db/index.server.ts";
import { listHistory } from "#/shared/db/index.server.ts";
import { findRecord, Snapshot } from "#/shared/life-record/index.server.ts";
import type { IdKey } from "#/shared/life-record/index.server.ts";
import { lifeKeyOf, timesOut, timeOut } from "#/shared/life-record/index.ts";
import type { Body } from "#/shared/life-record/index.ts";

/** @hime5 watashi-mcp.life-revisions.server.history-limit */
const HISTORY_LIMIT = 100;

const decodeSnapshot = Schema.decodeUnknownEffect(Snapshot);

const revisionOf =
  ({ record }: IdKey) =>
  (entry: HistoryEntry): Effect.Effect<Body> =>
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

const revisionsOf = (key: IdKey): Effect.Effect<readonly Body[], StoreFailure, Database> => {
  const toRevisions = (
    entries: readonly HistoryEntry[],
  ): Effect.Effect<readonly Body[], never, Database> =>
    Effect.forEach(entries, revisionOf(key), { concurrency: 1 });
  return findRecord(key).pipe(
    Effect.andThen(listHistory({ entity: key.record, id: key.id, limit: HISTORY_LIMIT })),
    Effect.flatMap(toRevisions),
  );
};

export const lifeRevisionList = (
  ref: string,
): Effect.Effect<readonly Body[], StoreFailure, Database> =>
  pipe(lifeKeyOf(ref), Effect.flatMap(revisionsOf));

export const lifeRevisions = (ref: string): Effect.Effect<Body, StoreFailure, Database> =>
  lifeRevisionList(ref).pipe(Effect.map((revisions) => ({ ref, revisions })));
