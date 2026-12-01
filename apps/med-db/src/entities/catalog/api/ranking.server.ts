import { asc, count, countDistinct, desc, eq } from "drizzle-orm";
import { Effect } from "effect";

import { fromCatalog } from "#/shared/db/index.server.ts";
import { part, song, video } from "#/shared/db/index.ts";

const songUses = countDistinct(part.videoId);

const videoParts = count(part.id);

export const rankSongs = Effect.fn("catalog.ranking.songs")(function* rankSongs(limit: number) {
  return yield* fromCatalog((db) =>
    db
      .select({ id: song.id, title: song.title, useCount: songUses })
      .from(song)
      .leftJoin(part, eq(part.songId, song.id))
      .groupBy(song.id)
      .orderBy(desc(songUses), asc(song.title), asc(song.id))
      .limit(limit),
  );
});

export const rankVideos = Effect.fn("catalog.ranking.videos")(function* rankVideos(limit: number) {
  return yield* fromCatalog((db) =>
    db
      .select({
        id: video.id,
        title: video.title,
        kind: video.kind,
        thumbnailUrl: video.thumbnailUrl,
        partCount: videoParts,
      })
      .from(video)
      .innerJoin(part, eq(part.videoId, video.id))
      .groupBy(video.id)
      .orderBy(desc(videoParts), asc(video.title), asc(video.id))
      .limit(limit),
  );
});
