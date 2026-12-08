import { desc } from "drizzle-orm";
import { Array as Arr, Effect } from "effect";
import type { Option } from "effect";

import type { Database } from "#/db/index.server.ts";
import { query } from "#/db/index.server.ts";
import { ownerProfile } from "#/db/index.ts";
import type { OwnerProfile, StorageFailed } from "#/db/index.ts";

/** @hime5 watashi-mcp.profile-store.server.latest */
const LATEST = 1;

/** @hime5 watashi-mcp.profile-store.server.latest-profile */
export const latestProfile: Effect.Effect<
  Option.Option<OwnerProfile>,
  StorageFailed,
  Database
> = query((db) => db.select().from(ownerProfile).orderBy(desc(ownerProfile.id)).limit(LATEST)).pipe(
  Effect.map(Arr.head),
);
