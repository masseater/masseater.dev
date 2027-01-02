import { eq, max } from "drizzle-orm";
import { Effect, Schema } from "effect";

import {
  commitAll,
  numbered,
  attempt,
  encodeJson,
  nextAfterMax,
  nowIso,
  Database,
} from "#/db/index.server.ts";
import type { RevisedWrite, WriteFailure } from "#/db/index.server.ts";
import { NOT_RETRACTED, SOURCES, lifeRecord, REVISION_OP } from "#/db/index.ts";
import type { LifeRecordName, Source, RevisionOp, StorageFailed } from "#/db/index.ts";

import { columnsOf } from "./life-record.ts";
import type { Body } from "./life-record.ts";
import type { LifeEntry } from "./life-store.server.ts";

/** @hime5 watashi-mcp.life-record.life-writer.snapshot */
export const Snapshot = Schema.Struct({
  source: Schema.Literals(SOURCES),
  body: Schema.Record(Schema.String, Schema.Unknown),
  retractedAt: Schema.String,
  retractReason: Schema.String,
});

export type SnapshotValue = typeof Snapshot.Type;

/** @hime5 watashi-mcp.life-record.life-writer.new-record */
export type NewRecord = Readonly<{ record: LifeRecordName; source: Source; body: Body }>;

/** @hime5 watashi-mcp.life-record.life-writer.writer */
export type Writer = Readonly<{ actor: string }>;

/** @hime5 watashi-mcp.life-record.life-writer.replacement */
export type Replacement = Readonly<{ entry: LifeEntry; snapshot: SnapshotValue; op: RevisionOp }>;

/** @hime5 watashi-mcp.life-record.life-writer.succession */
export type Succession = Readonly<{ ended: Replacement; created: NewRecord }>;

/** @hime5 watashi-mcp.life-record.life-writer.stamp */
type Stamp = Readonly<{ actor: string; now: string }>;

/** @hime5 watashi-mcp.life-record.life-writer.numbered */
type Numbered = NewRecord & Readonly<{ id: number }>;

/** @hime5 watashi-mcp.life-writer.server.no-reason */
const NO_REASON = "";

/** @hime5 watashi-mcp.life-writer.server.next-id */
const nextId: Effect.Effect<number, WriteFailure, Database> = attempt((db) =>
  db.select({ max: max(lifeRecord.id) }).from(lifeRecord),
).pipe(Effect.map(nextAfterMax));

export const snapshotOf = ({ row, body }: LifeEntry): SnapshotValue => ({
  source: row.source,
  body,
  retractedAt: row.retractedAt,
  retractReason: row.retractReason,
});

const insertion = ({
  actor,
  now,
}: Stamp): ((numbered: Numbered) => Effect.Effect<RevisedWrite, never, Database>) =>
  Effect.fn(function* insertLifeRow({
    id,
    record,
    source,
    body,
  }: Numbered): Effect.fn.Return<RevisedWrite, never, Database> {
    const encoded = yield* encodeJson(body);
    const snapshot: SnapshotValue = {
      source,
      body,
      retractedAt: NOT_RETRACTED,
      retractReason: NO_REASON,
    };
    const row = { id, record, source, ...columnsOf(record)(body), body: encoded };
    return {
      record: {
        entity: record,
        entityId: String(id),
        op: REVISION_OP.create,
        body: snapshot,
        actor,
        at: now,
      },
      write: (yield* Database).db
        .insert(lifeRecord)
        .values({ ...row, createdAt: now, updatedAt: now }),
    };
  });

const replacement = ({
  actor,
  now,
}: Stamp): ((replacement: Replacement) => Effect.Effect<RevisedWrite, never, Database>) =>
  Effect.fn(function* replaceLifeRow({
    entry,
    snapshot,
    op,
  }: Replacement): Effect.fn.Return<RevisedWrite, never, Database> {
    const { record, id } = entry.row;
    const encoded = yield* encodeJson(snapshot.body);
    const columns = { ...columnsOf(record)(snapshot.body), body: encoded };
    return {
      record: { entity: record, entityId: String(id), op, body: snapshot, actor, at: now },
      write: (yield* Database).db
        .update(lifeRecord)
        .set({ ...snapshot, ...columns, updatedAt: now })
        .where(eq(lifeRecord.id, id)),
    };
  });

export const insertRecord = ({
  actor,
}: Writer): ((created: NewRecord) => Effect.Effect<number, StorageFailed, Database>) =>
  Effect.fn(
    function* insertLifeRecord(created: NewRecord) {
      const now = yield* nowIso;
      const id = yield* nextId;
      const inserted = yield* insertion({ actor, now })({ ...created, id });
      yield* commitAll([inserted]);
      return id;
    },
    (effect) => numbered(effect),
  );

export const replaceRecord = ({
  actor,
}: Writer): ((replaced: Replacement) => Effect.Effect<void, StorageFailed, Database>) =>
  Effect.fn(
    function* replaceLifeRecord(replaced: Replacement) {
      const now = yield* nowIso;
      const changed = yield* replacement({ actor, now })(replaced);
      yield* commitAll([changed]);
    },
    (effect) => numbered(effect),
  );

export const succeedRecord = ({
  actor,
}: Writer): ((succession: Succession) => Effect.Effect<number, StorageFailed, Database>) =>
  Effect.fn(
    function* succeedLifeRecord({ ended, created }: Succession) {
      const now = yield* nowIso;
      const id = yield* nextId;
      const changed = yield* replacement({ actor, now })(ended);
      const inserted = yield* insertion({ actor, now })({ ...created, id });
      yield* commitAll([changed, inserted]);
      return id;
    },
    (effect) => numbered(effect),
  );
