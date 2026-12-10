import { asc, eq } from "drizzle-orm";
import { Array as Arr, Effect, Option, Record as Rec, Schema, pipe } from "effect";

import type { Database } from "#/db/index.server.ts";
import { query } from "#/db/index.server.ts";
import {
  ownerTrait,
  ownerTraitEvidence,
  ownerTraitJa,
  ownerTraitVector,
  traitCursor,
} from "#/db/index.ts";
import type { OwnerTrait, OwnerTraitEvidence, TraitOrigin, StorageFailed } from "#/db/index.ts";

import { traitRefOf } from "./trait-state.ts";
import type { Evidence, JaRows, TraitState } from "./trait-state.ts";
import type { Vector } from "./trait-vector.ts";

/** @hime5 watashi-mcp.trait-store.server.one-row */
const ONE_ROW = 1;

/** @hime5 watashi-mcp.trait.trait-store.vector-json */
const VectorJson = Schema.Finite.pipe(Schema.Array, Schema.fromJsonString);

const decodeVector = Schema.decodeUnknownOption(VectorJson);

const evidenceOf = (row: OwnerTraitEvidence): Evidence => ({
  source: row.source,
  quote: row.quote,
  stance: row.stance,
  scope: row.scope,
  observedAt: row.observedAt,
});

const stateOf =
  (evidence: readonly OwnerTraitEvidence[]) =>
  (row: OwnerTrait): TraitState => ({
    key: { existing: row.id },
    kind: row.kind,
    scope: row.scope,
    statement: row.statement,
    why: row.why,
    status: row.status,
    supersededBy: pipe(
      Option.fromNullishOr(row.supersededBy),
      Option.map((id) => ({ existing: id })),
    ),
    evidence: pipe(
      evidence,
      Arr.filter((item) => item.traitId === row.id),
      Arr.map(evidenceOf),
    ),
  });

/** @hime5 watashi-mcp.trait-store.server.load-traits */
export const loadTraits: Effect.Effect<readonly TraitState[], StorageFailed, Database> = Effect.gen(
  function* loadAllTraits() {
    const rows = yield* query((db) => db.select().from(ownerTrait).orderBy(asc(ownerTrait.id)));
    const evidence = yield* query((db) => db.select().from(ownerTraitEvidence));
    return pipe(rows, Arr.map(stateOf(evidence)));
  },
);

/** @hime5 watashi-mcp.trait-store.server.load-trait-vectors */
export const loadTraitVectors: Effect.Effect<
  Readonly<Record<string, Vector>>,
  StorageFailed,
  Database
> = query((db) => db.select().from(ownerTraitVector)).pipe(
  Effect.map((rows) =>
    Rec.fromEntries(
      pipe(
        rows,
        Arr.flatMap((row) =>
          pipe(
            decodeVector(row.vector),
            Option.map((vector) => [traitRefOf(row.traitId), vector] as const),
            Option.toArray,
          ),
        ),
      ),
    ),
  ),
);

export const cursorOf = (
  origin: TraitOrigin,
): Effect.Effect<Option.Option<string>, StorageFailed, Database> =>
  query((db) =>
    db
      .select({ position: traitCursor.position })
      .from(traitCursor)
      .where(eq(traitCursor.origin, origin))
      .limit(ONE_ROW),
  ).pipe(
    Effect.map((rows) =>
      pipe(
        Arr.head(rows),
        Option.map((row) => row.position),
      ),
    ),
  );

/** @hime5 watashi-mcp.trait-store.server.load-trait-ja */
export const loadTraitJa: Effect.Effect<JaRows, StorageFailed, Database> = query((db) =>
  db.select().from(ownerTraitJa),
).pipe(
  Effect.map((rows) =>
    pipe(
      rows,
      Rec.fromIterableBy((row) => String(row.traitId)),
    ),
  ),
);
