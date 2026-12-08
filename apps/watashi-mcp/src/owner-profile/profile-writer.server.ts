import { Effect } from "effect";

import type { Database } from "#/db/index.server.ts";
import { query } from "#/db/index.server.ts";
import { ownerProfile } from "#/db/index.ts";
import type { OwnerProfile, StorageFailed } from "#/db/index.ts";

export type NewProfile = Omit<OwnerProfile, "id">;

export const saveProfile = (row: NewProfile): Effect.Effect<void, StorageFailed, Database> =>
  query((db) => db.insert(ownerProfile).values(row)).pipe(Effect.asVoid);
