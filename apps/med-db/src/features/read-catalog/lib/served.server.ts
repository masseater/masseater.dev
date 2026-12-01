import { Effect } from "effect";

import { CatalogDb } from "#/shared/db/index.server.ts";

export type ById = Readonly<{ id: number }>;

export const served = <Args, Found>(
  read: (args: Args) => Effect.Effect<Found, never, CatalogDb>,
): Effect.Effect<(args: Args) => Effect.Effect<Found>, never, CatalogDb> =>
  Effect.gen(function* withCatalog() {
    const db = yield* CatalogDb;
    return (args: Args): Effect.Effect<Found> =>
      read(args).pipe(Effect.provideService(CatalogDb, db));
  });
