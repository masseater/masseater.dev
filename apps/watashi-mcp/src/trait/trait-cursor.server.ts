import { eq } from "drizzle-orm";
import { Array as Arr, Effect, Option, pipe } from "effect";

import type { Database } from "#/db/index.server.ts";
import { query } from "#/db/index.server.ts";
import { traitCursor } from "#/db/index.ts";
import type { TraitOrigin, StorageFailed } from "#/db/index.ts";

/** @hime5 watashi-mcp.trait-store.server.one-row */
const ONE_ROW = 1;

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
