import { asc, desc, eq, gt } from "drizzle-orm";
import { Effect } from "effect";

import { fromCatalog } from "#/shared/db/index.server.ts";
import { song, songUse, video, videoPartCount } from "#/shared/db/index.ts";

const NONE = 0;

export const rankSongs = Effect.fn("catalog.ranking.songs")(function* rankSongs(limit: number) {
  return yield* fromCatalog((db) =>
    db
      .select({ id: song.id, title: song.title, useCount: songUse.uses })
      .from(songUse)
      .innerJoin(song, eq(song.id, songUse.songId))
      .where(gt(songUse.uses, NONE))
      .orderBy(desc(songUse.uses), asc(song.title), asc(song.id))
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
        partCount: videoPartCount.parts,
      })
      .from(videoPartCount)
      .innerJoin(video, eq(video.id, videoPartCount.videoId))
      .where(gt(videoPartCount.parts, NONE))
      .orderBy(desc(videoPartCount.parts), asc(video.title), asc(video.id))
      .limit(limit),
  );
});
