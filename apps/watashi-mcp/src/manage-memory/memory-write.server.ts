import { MemoView } from "@masseater.dev/watashi-protocol";
import { Array as Arr, Effect, Option, Schema } from "effect";

import { InvalidRecord, MemoryNotFound, MemoryRestricted } from "#/api/index.ts";
import type { StoreFailure } from "#/api/index.ts";
import type { Database } from "#/db/index.server.ts";
import { encodeJson, findRevision, nowIso } from "#/db/index.server.ts";
import { NOT_RETRACTED, NO_GROUP, REVISION_OP, REVISION_ENTITY, MEMORY_KIND } from "#/db/index.ts";
import type { Memory } from "#/db/index.ts";
import {
  findMemory,
  MemorySnapshot,
  OWNER_REACH,
  create as createMemo,
  reachOf,
  reaches,
  resultOf,
  save,
  snapshotOf,
} from "#/memory/index.server.ts";
import type { MemoryResult, MemorySnapshotValue, Reach, Writer } from "#/memory/index.server.ts";
import type { MemoryWriteValue } from "#/memory/index.ts";

type MemoViewValue = typeof MemoView.Type;

const decodeSnapshot = Schema.decodeUnknownEffect(Schema.fromJsonString(MemorySnapshot));

const encodeView = Schema.encodeEffect(Schema.fromJsonString(MemoView));

/** @hime5 watashi-mcp.memory-write.server.no-view */
const NO_VIEW = "";

const viewOf = (view: MemoViewValue | undefined, current: string): Effect.Effect<string> =>
  Option.match(Option.fromUndefinedOr(view), {
    onNone: () => Effect.succeed(current),
    onSome: (next) => encodeView(next).pipe(Effect.orDie),
  });

const notFound = (input: MemoryWriteValue): MemoryNotFound =>
  MemoryNotFound.make({ project: input.project, memoryName: input.name });

const restricted = (input: Named): MemoryRestricted =>
  MemoryRestricted.make({ project: input.project, memoryName: input.name });

/** @hime5 watashi-mcp.manage-memory.memory-write.named */
type Named = Readonly<{ project: string; name: string }>;

/** @hime5 watashi-mcp.manage-memory.memory-write.release-target */
export type ReleaseTarget = Readonly<{ project: string; name: string; group: string }>;

const orKeep = <Value>(value: Value | undefined, current: Value): Value => value ?? current;

const present = <Value>(
  value: Value | undefined,
  message: string,
): Effect.Effect<Value, InvalidRecord> =>
  Effect.fromOption(Option.fromUndefinedOr(value)).pipe(
    Effect.mapError(() => InvalidRecord.make({ message })),
  );

const required = (value: string | undefined, field: string): Effect.Effect<string, InvalidRecord> =>
  present(value, `Pass ${field} to create a new memo.`);

const reachOfWriter = (writer: Writer, group: string | undefined): Reach => {
  if (writer.owner === true) {
    return OWNER_REACH;
  }
  return reachOf(group);
};

/** @hime5 watashi-mcp.manage-memory.memory-write.comparable */
type Comparable = Readonly<
  Record<
    Exclude<keyof MemorySnapshotValue, "project" | "name" | "retractReason">,
    MemorySnapshotValue[keyof MemorySnapshotValue]
  >
>;

const comparable = (snapshot: MemorySnapshotValue): Comparable => ({
  description: snapshot.description,
  content: snapshot.content,
  evidence: snapshot.evidence,
  retractedAt: snapshot.retractedAt,
  view: snapshot.view,
  kind: snapshot.kind,
  tags: snapshot.tags,
  sources: snapshot.sources,
  asOf: snapshot.asOf,
  group: snapshot.group,
});

const checked = (
  snapshot: MemorySnapshotValue,
): Effect.Effect<MemorySnapshotValue, InvalidRecord> => {
  const { kind, sources, asOf } = snapshot;
  const missingSources = kind === MEMORY_KIND.finding && Arr.isReadonlyArrayEmpty(sources ?? []);
  const missingDate =
    (kind === MEMORY_KIND.finding || kind === MEMORY_KIND.decision) && (asOf ?? "") === "";
  if (missingSources) {
    return Effect.fail(
      InvalidRecord.make({ message: "A finding needs at least one source URL in sources." }),
    );
  }
  if (missingDate) {
    return Effect.fail(
      InvalidRecord.make({ message: `A ${kind} needs asOf, the day it was verified or decided.` }),
    );
  }
  return Effect.succeed(snapshot);
};

/** @hime5 watashi-mcp.manage-memory.memory-write.edit */
type Edit = (
  writer: Writer,
  row: Memory,
) => (input: MemoryWriteValue) => Effect.Effect<MemoryResult, StoreFailure, Database>;

const create = (
  writer: Writer,
): ((input: MemoryWriteValue) => Effect.Effect<MemoryResult, StoreFailure, Database>) =>
  Effect.fn(function* createMemory(
    input: MemoryWriteValue,
  ): Effect.fn.Return<MemoryResult, StoreFailure, Database> {
    const description = yield* required(input.description, "description");
    const content = yield* required(input.content, "content");
    const view = yield* viewOf(input.view, NO_VIEW);
    const snapshot = yield* checked({
      project: input.project,
      name: input.name,
      description,
      content,
      evidence: input.evidence ?? [],
      view,
      kind: input.kind ?? MEMORY_KIND.note,
      tags: input.tags ?? [],
      sources: input.sources ?? [],
      asOf: input.asOf ?? "",
      group: input.group ?? NO_GROUP,
      retractedAt: NOT_RETRACTED,
      retractReason: "",
    });
    return yield* createMemo(writer)(snapshot);
  });

const restore: Edit = (writer, row) => (input) =>
  present(input.restoreTo, "Pass restoreTo together with restore.").pipe(
    Effect.flatMap((rev) => findRevision({ entity: REVISION_ENTITY.memory, id: row.id, rev })),
    Effect.flatMap((revision) => decodeSnapshot(revision.body).pipe(Effect.orDie)),
    Effect.flatMap((snapshot) =>
      save({ writer, op: REVISION_OP.restore })({
        id: row.id,
        snapshot: { ...snapshot, group: row.groupName },
      }),
    ),
  );

const retract: Edit = (writer, row) =>
  Effect.fn(function* retractMemory(input) {
    const retractReason = yield* present(input.reason, "Pass reason together with retract.");
    const retractedAt = yield* nowIso;
    const current = yield* snapshotOf(row);
    return yield* save({ writer, op: REVISION_OP.retract })({
      id: row.id,
      snapshot: {
        ...current,
        retractedAt,
        retractReason,
      },
    });
  });

const update: Edit = (writer, row) =>
  Effect.fn(function* updateMemory(input) {
    const current = yield* snapshotOf(row);
    const view = yield* viewOf(input.view, current.view);
    const next = yield* checked({
      ...current,
      description: orKeep(input.description, current.description),
      content: orKeep(input.content, current.content),
      evidence: orKeep(input.evidence, current.evidence),
      view,
      kind: orKeep(input.kind, current.kind),
      tags: orKeep(input.tags, current.tags),
      sources: orKeep(input.sources, current.sources),
      asOf: orKeep(input.asOf, current.asOf),
      group: orKeep(input.group, current.group),
      retractedAt: NOT_RETRACTED,
      retractReason: "",
    });
    const before = yield* encodeJson(comparable(current));
    const after = yield* encodeJson(comparable(next));
    if (before === after) {
      return resultOf(row.id);
    }
    return yield* save({ writer, op: REVISION_OP.update })({ id: row.id, snapshot: next });
  });

const editFor = (input: MemoryWriteValue): Edit => {
  if (Option.isSome(Option.fromUndefinedOr(input.restoreTo))) {
    return restore;
  }
  if (input.retract === true) {
    return retract;
  }
  return update;
};

const change =
  (writer: Writer, input: MemoryWriteValue) =>
  (row: Memory): Effect.Effect<MemoryResult, StoreFailure, Database> => {
    if (reaches(reachOfWriter(writer, input.group))(row)) {
      return editFor(input)(writer, row)(input);
    }
    return Effect.fail(restricted(input));
  };

const needsExisting = (input: MemoryWriteValue): boolean =>
  input.retract === true || Option.isSome(Option.fromUndefinedOr(input.restoreTo));

const createOrFail =
  (writer: Writer) =>
  (input: MemoryWriteValue): Effect.Effect<MemoryResult, StoreFailure, Database> => {
    if (needsExisting(input)) {
      return Effect.fail(notFound(input));
    }
    return create(writer)(input);
  };

export const writeMemory =
  (writer: Writer) =>
  (input: MemoryWriteValue): Effect.Effect<MemoryResult, StoreFailure, Database> => {
    const created = createOrFail(writer);
    const changed = change(writer, input);
    return findMemory(input).pipe(
      Effect.flatMap(
        Option.match({
          onNone: () => created(input),
          onSome: changed,
        }),
      ),
    );
  };

export const unrestrictMemory = (
  writer: Writer,
): ((input: ReleaseTarget) => Effect.Effect<MemoryResult, StoreFailure, Database>) =>
  Effect.fn(function* unrestrict(
    input: ReleaseTarget,
  ): Effect.fn.Return<MemoryResult, StoreFailure, Database> {
    const found = yield* findMemory(input);
    const row = yield* Effect.fromOption(found).pipe(
      Effect.mapError(() =>
        MemoryNotFound.make({ project: input.project, memoryName: input.name }),
      ),
    );
    if (!reaches(reachOfWriter(writer, input.group))(row)) {
      return yield* restricted(input);
    }
    const current = yield* snapshotOf(row);
    return yield* save({ writer, op: REVISION_OP.update })({
      id: row.id,
      snapshot: { ...current, group: NO_GROUP },
    });
  });
