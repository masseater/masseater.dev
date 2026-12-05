import { Array as Arr, Effect, Option, pipe } from "effect";

import { NO_ROWS, fromCatalog } from "#/shared/db/index.server.ts";
import { catalogTotal } from "#/shared/db/index.ts";

type TotalName = typeof catalogTotal.$inferSelect.name;

export const getStats = fromCatalog((db) => db.select().from(catalogTotal)).pipe(
  Effect.map((rows) => {
    const valueOf = (name: TotalName): number =>
      pipe(
        Arr.findFirst(rows, (row) => row.name === name),
        Option.match({ onNone: () => NO_ROWS, onSome: (row) => row.value }),
      );
    return {
      songs: valueOf("songs"),
      videos: valueOf("videos"),
      parts: valueOf("parts"),
      people: valueOf("people"),
    };
  }),
  Effect.withSpan("catalog.stats"),
);
