import { eq, max } from "drizzle-orm";
import { Effect, Option, Schema } from "effect";

import {
  commit,
  numbered,
  attempt,
  encodeJson,
  nextAfterMax,
  nowIso,
  Database,
} from "#/shared/db/index.server.ts";
import type { WriteFailure } from "#/shared/db/index.server.ts";
import { memory, MEMORY_KINDS, NO_GROUP } from "#/shared/db/index.ts";
import type { Memory, RevisionOp, StorageFailed } from "#/shared/db/index.ts";
import { REVISION_OP } from "#/shared/db/revision.table.ts";

import { MemorySource } from "./memory-source.ts";
import { evidenceOf, sourcesOf, tagsOf } from "./memory-store.server.ts";

const StringList = Schema.Array(Schema.String);

const SourceList = Schema.Array(MemorySource);

export const MemorySnapshot = Schema.Struct({
  project: Schema.String,
  name: Schema.String,
  description: Schema.String,
  content: Schema.String,
  evidence: Schema.Array(Schema.String),
  view: Schema.optionalKey(Schema.String),
  kind: Schema.optionalKey(Schema.Literals(MEMORY_KINDS)),
  tags: Schema.optionalKey(StringList),
  sources: Schema.optionalKey(SourceList),
  asOf: Schema.optionalKey(Schema.String),
  group: Schema.optionalKey(Schema.String),
  retractedAt: Schema.String,
  retractReason: Schema.String,
});

export type MemorySnapshotValue = typeof MemorySnapshot.Type;

export type MemorySnapshotFull = Required<MemorySnapshotValue>;

export type Writer = Readonly<{ actor: string; owner?: true }>;

export type Target = Readonly<{ writer: Writer; op: RevisionOp }>;

export type Saved = Readonly<{ id: number; snapshot: MemorySnapshotValue }>;

export type MemoryResult = Readonly<{ written: readonly string[]; notices: readonly never[] }>;

/** @hime5 watashi-mcp.memory-writer.server.next-id */
const nextId: Effect.Effect<number, WriteFailure, Database> = attempt((db) =>
  db.select({ max: max(memory.id) }).from(memory),
).pipe(Effect.map(nextAfterMax));

export const snapshotOf = (row: Memory): MemorySnapshotFull => ({
  project: row.project,
  name: row.name,
  description: row.description,
  content: row.content,
  evidence: evidenceOf(row),
  view: row.view,
  kind: row.kind,
  tags: tagsOf(row),
  sources: sourcesOf(row),
  asOf: row.asOf,
  group: row.groupName,
  retractedAt: row.retractedAt,
  retractReason: row.retractReason,
});

export const resultOf = (id: number): MemoryResult => ({ written: [`memory:${id}`], notices: [] });

const write =
  ({ writer, op }: Target) =>
  ({ id, snapshot }: Saved): Effect.Effect<MemoryResult, WriteFailure, Database> =>
    Effect.gen(function* writeMemoryRow() {
      const db = yield* Database;
      const now = yield* nowIso;
      const evidence = yield* encodeJson(snapshot.evidence);
      const tags = yield* encodeJson(snapshot.tags ?? []);
      const sources = yield* encodeJson(snapshot.sources ?? []);
      const row = {
        project: snapshot.project,
        name: snapshot.name,
        description: snapshot.description,
        content: snapshot.content,
        evidence,
        view: snapshot.view ?? "",
        kind: snapshot.kind ?? "note",
        tags,
        sources,
        asOf: snapshot.asOf ?? "",
        groupName: snapshot.group ?? NO_GROUP,
        retractedAt: snapshot.retractedAt,
        retractReason: snapshot.retractReason,
        updatedAt: now,
      };
      const statement = Option.match(
        Option.liftPredicate(op, (value) => value === "create"),
        {
          onNone: () => db.update(memory).set(row).where(eq(memory.id, id)),
          onSome: () => db.insert(memory).values({ ...row, id, createdAt: now }),
        },
      );
      const revision = { entity: "memory" as const, entityId: String(id), op, body: snapshot };
      yield* commit({ ...revision, actor: writer.actor, at: now })(statement);
      return resultOf(id);
    });

export const save =
  (target: Target) =>
  (saved: Saved): Effect.Effect<MemoryResult, StorageFailed, Database> =>
    numbered(write(target)(saved));

export const create =
  (writer: Writer) =>
  (snapshot: MemorySnapshotValue): Effect.Effect<MemoryResult, StorageFailed, Database> =>
    nextId.pipe(
      Effect.flatMap((id) => write({ writer, op: REVISION_OP.create })({ id, snapshot })),
      numbered,
    );
