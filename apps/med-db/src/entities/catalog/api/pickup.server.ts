import { inArray } from "drizzle-orm";
import { Array as Arr, Effect, Random, pipe } from "effect";

import { fromCatalog } from "#/shared/db/index.server.ts";
import { song, video } from "#/shared/db/index.ts";

type Row = Readonly<{ id: number }>;

const drawn = (rows: readonly Row[], limit: number): Effect.Effect<number[]> =>
  Random.shuffle(rows).pipe(
    Effect.map((shuffled) =>
      pipe(
        Arr.take(shuffled, limit),
        Arr.map(({ id }) => id),
      ),
    ),
  );

/**
 * Draws the given number of videos at random, with what a card shows.
 *
 * @stability experimental
 */
export const pickVideos = Effect.fn("catalog.pickup.videos")(function* pickVideos(limit: number) {
  const rows = yield* fromCatalog((db) => db.select({ id: video.id }).from(video));
  const ids = yield* drawn(rows, limit);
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

/**
 * Draws the given number of songs at random.
 *
 * @stability experimental
 */
export const pickSongs = Effect.fn("catalog.pickup.songs")(function* pickSongs(limit: number) {
  const rows = yield* fromCatalog((db) => db.select({ id: song.id }).from(song));
  const ids = yield* drawn(rows, limit);
  return yield* fromCatalog((db) =>
    db.select({ id: song.id, title: song.title }).from(song).where(inArray(song.id, ids)),
  );
});
