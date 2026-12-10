import { eq, max } from "drizzle-orm";
import { Array as Arr, Effect, Option, Order, Record as Rec, pipe } from "effect";

import {
  commitWith,
  attempt,
  nextAfterMax,
  nowIso,
  toStorageFailed,
  Database,
} from "#/db/index.server.ts";
import type { RevisedWrite, Statement, WriteFailure, Build } from "#/db/index.server.ts";
import {
  ownerTrait,
  ownerTraitEvidence,
  ownerTraitVector,
  traitCursor,
  REVISION_ENTITY,
  REVISION_OP,
  TRAIT_STATUS,
} from "#/db/index.ts";
import type { TraitOrigin, RevisionOp, StorageFailed } from "#/db/index.ts";

import { keyText } from "./trait-state.ts";
import type { Plan, TraitKey, TraitState } from "./trait-state.ts";

/** @hime5 watashi-mcp.trait.trait-writer.cursor */
export type Cursor = Readonly<{ origin: TraitOrigin; position: string }>;

/** @hime5 watashi-mcp.trait.trait-writer.vector-texts */
export type VectorTexts = Readonly<Record<string, string>>;

/** @hime5 watashi-mcp.trait.trait-writer.saving */
export type Saving = Readonly<{ plan: Plan; vectors: VectorTexts; cursor: Cursor; actor: string }>;

/** @hime5 watashi-mcp.trait.trait-writer.stamp */
type Stamp = Readonly<{
  idOf: (key: TraitKey) => number;
  vectors: VectorTexts;
  actor: string;
  at: string;
}>;

/** @hime5 watashi-mcp.trait.trait-writer.trait-write */
type TraitWrite = Readonly<{ revised: RevisedWrite; extra: readonly Statement[] }>;

/** @hime5 watashi-mcp.trait-writer.server.next-id */
const nextId: Effect.Effect<number, WriteFailure, Database> = attempt((db) =>
  db.select({ max: max(ownerTrait.id) }).from(ownerTrait),
).pipe(Effect.map(nextAfterMax));

const createdIndex = (trait: TraitState): readonly number[] => {
  if ("created" in trait.key) {
    return [trait.key.created];
  }
  return [];
};

const idsOf = (plan: Plan, first: number): ((key: TraitKey) => number) => {
  const created = pipe(
    plan.touched,
    Arr.flatMap(createdIndex),
    Arr.sortWith((index: number) => index, Order.Number),
  );
  return (key) => {
    if ("existing" in key) {
      return key.existing;
    }
    const offset = pipe(
      Arr.findFirstIndex(created, (index) => index === key.created),
      Option.getOrElse(() => created.length),
    );
    return first + offset;
  };
};

const opOf = (trait: TraitState): RevisionOp => {
  if ("created" in trait.key) {
    return REVISION_OP.create;
  }
  if (trait.status === TRAIT_STATUS.retracted) {
    return REVISION_OP.retract;
  }
  return REVISION_OP.update;
};

const traitStatement =
  (trait: TraitState, id: number, row: typeof ownerTrait.$inferInsert): Build<Statement> =>
  (db) => {
    if ("created" in trait.key) {
      return db.insert(ownerTrait).values({ ...row, id });
    }
    return db.update(ownerTrait).set(row).where(eq(ownerTrait.id, id));
  };

/** @hime5 watashi-mcp.trait-writer.server.max-parameters */
const MAX_PARAMETERS = 100;

/** @hime5 watashi-mcp.trait-writer.server.evidence-columns */
const EVIDENCE_COLUMNS = 6;

/** @hime5 watashi-mcp.trait-writer.server.evidence-per-insert */
const EVIDENCE_PER_INSERT = Math.floor(MAX_PARAMETERS / EVIDENCE_COLUMNS);

type EvidenceRow = typeof ownerTraitEvidence.$inferInsert;

const evidenceStatements =
  (trait: TraitState, id: number): Build<readonly Statement[]> =>
  (db) => {
    const cleared = db.delete(ownerTraitEvidence).where(eq(ownerTraitEvidence.traitId, id));
    const inserts = pipe(
      trait.evidence,
      Arr.map((item): EvidenceRow => ({ ...item, traitId: id })),
      Arr.chunksOf(EVIDENCE_PER_INSERT),
      Arr.map((rows): Statement => db.insert(ownerTraitEvidence).values([...rows])),
    );
    return [cleared, ...inserts];
  };

const vectorStatements =
  (
    trait: TraitState,
    id: number,
    { vectors, at }: Pick<Stamp, "vectors" | "at">,
  ): Build<readonly Statement[]> =>
  (db) => {
    const cleared = db.delete(ownerTraitVector).where(eq(ownerTraitVector.traitId, id));
    return Option.match(Rec.get(vectors, keyText(trait.key)), {
      onNone: () => [cleared],
      onSome: (vector) => [
        cleared,
        db.insert(ownerTraitVector).values({ traitId: id, vector, updatedAt: at }),
      ],
    });
  };

const writesOf =
  ({ idOf, vectors, actor, at }: Stamp) =>
  (trait: TraitState): Build<TraitWrite> =>
  (db) => {
    const id = idOf(trait.key);
    const snapshot = {
      kind: trait.kind,
      scope: trait.scope,
      statement: trait.statement,
      why: trait.why,
      status: trait.status,
      supersededBy: pipe(trait.supersededBy, Option.map(idOf), Option.getOrNull),
    };
    return {
      revised: {
        record: {
          entity: REVISION_ENTITY.ownerTrait,
          entityId: String(id),
          op: opOf(trait),
          body: { ...snapshot, evidence: trait.evidence },
          actor,
          at,
        },
        write: traitStatement(trait, id, { ...snapshot, createdAt: at, updatedAt: at })(db),
      },
      extra: [
        ...evidenceStatements(trait, id)(db),
        ...vectorStatements(trait, id, { vectors, at })(db),
      ],
    };
  };

const cursorWrite =
  (cursor: Cursor, at: string): Build<Statement> =>
  (db) =>
    db
      .insert(traitCursor)
      .values({ ...cursor, updatedAt: at })
      .onConflictDoUpdate({
        target: traitCursor.origin,
        set: { position: cursor.position, updatedAt: at },
      });

const commitTraits = (
  writes: Arr.NonEmptyReadonlyArray<TraitWrite>,
  advance: Statement,
): Effect.Effect<void, WriteFailure, Database> =>
  commitWith({
    writes: pipe(
      writes,
      Arr.map((item) => item.revised),
    ),
    extra: [
      ...pipe(
        writes,
        Arr.flatMap((item) => item.extra),
      ),
      advance,
    ],
  });

export const saveTraits = ({
  plan,
  vectors,
  cursor,
  actor,
}: Saving): Effect.Effect<void, StorageFailed, Database> =>
  Effect.gen(function* saveTraitPlan() {
    const db = yield* Database;
    const at = yield* nowIso;
    const first = yield* nextId;
    const stamp = { idOf: idsOf(plan, first), vectors, actor, at };
    const writes = pipe(
      plan.touched,
      Arr.map((trait) => writesOf(stamp)(trait)(db)),
    );
    const advance = cursorWrite(cursor, at)(db);
    yield* Arr.match(writes, {
      onEmpty: () => attempt(() => db.batch([advance])).pipe(Effect.asVoid),
      onNonEmpty: (nonEmpty) => commitTraits(nonEmpty, advance),
    });
  }).pipe(Effect.mapError(toStorageFailed));
