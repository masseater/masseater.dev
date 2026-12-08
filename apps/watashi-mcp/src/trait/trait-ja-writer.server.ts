import { Effect } from "effect";

import type { Database } from "#/db/index.server.ts";
import { query } from "#/db/index.server.ts";
import { ownerTraitJa } from "#/db/index.ts";
import type { OwnerTraitJa, StorageFailed } from "#/db/index.ts";

export const saveTraitJa = (row: OwnerTraitJa): Effect.Effect<void, StorageFailed, Database> =>
  query((db) =>
    db
      .insert(ownerTraitJa)
      .values(row)
      .onConflictDoUpdate({
        target: ownerTraitJa.traitId,
        set: {
          sourceStatement: row.sourceStatement,
          sourceWhy: row.sourceWhy,
          statement: row.statement,
          why: row.why,
          updatedAt: row.updatedAt,
        },
      }),
  ).pipe(Effect.asVoid);
