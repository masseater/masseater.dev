import { eq, inArray } from "drizzle-orm";
import { Array as Arr, Effect, Random, pipe } from "effect";

import { fromCatalog } from "#/shared/db/index.server.ts";
import { video } from "#/shared/db/index.ts";

const MEDLEY = "medley";

/** @stability experimental */
export const pickMedleys = Effect.fn("catalog.pickup.medleys")(function* pickMedleys(
  limit: number,
) {
  const rows = yield* fromCatalog((db) =>
    db.select({ id: video.id }).from(video).where(eq(video.kind, MEDLEY)),
  );
  const shuffled = yield* Random.shuffle(rows);
  const ids = pipe(
    Arr.take(shuffled, limit),
    Arr.map(({ id }) => id),
  );
  return yield* fromCatalog((db) =>
    db
      .select({
        id: video.id,
        title: video.title,
        kind: video.kind,
        thumbnailUrl: video.thumbnailUrl,
        uploader: video.uploader,
        publishedAt: video.publishedAt,
      })
      .from(video)
      .where(inArray(video.id, ids)),
  );
});
