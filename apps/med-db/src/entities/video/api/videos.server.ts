import { containingPattern } from "@masseater.dev/like-pattern";
import { and, countDistinct, eq, like, or } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import { Array, Effect, Option, pipe } from "effect";

import type { VideoFilter } from "#/entities/video/model/video-search.ts";
import { NO_ROWS, keywordOf, fromCatalog } from "#/shared/db/index.server.ts";
import { part, video } from "#/shared/db/index.ts";

const keywordCondition = (filter: VideoFilter): SQL | undefined =>
  keywordOf(filter.keyword).pipe(
    Option.map((value) =>
      or(
        like(video.title, containingPattern(value)),
        like(video.videoId, containingPattern(value)),
        like(video.uploader, containingPattern(value)),
      ),
    ),
    Option.getOrUndefined,
  );

const kindCondition = (filter: VideoFilter): SQL | undefined =>
  Option.fromUndefinedOr(filter.kind).pipe(
    Option.map((kind) => eq(video.kind, kind)),
    Option.getOrUndefined,
  );

export const listVideos = Effect.fn("catalog.videos")(function* listVideos(filter: VideoFilter) {
  const [videos, counts] = yield* Effect.all(
    [
      fromCatalog((db) =>
        db
          .select({
            id: video.id,
            title: video.title,
            kind: video.kind,
            videoId: video.videoId,
            uploader: video.uploader,
            publishedAt: video.publishedAt,
            thumbnailUrl: video.thumbnailUrl,
          })
          .from(video)
          .where(and(keywordCondition(filter), kindCondition(filter)))
          .orderBy(video.title),
      ),
      fromCatalog((db) =>
        db
          .select({ videoId: part.videoId, parts: countDistinct(part.id) })
          .from(part)
          .groupBy(part.videoId),
      ),
    ],
    { concurrency: "unbounded" },
  );
  const parts = new Map(
    pipe(
      counts,
      Array.map((row) => [row.videoId, row.parts]),
    ),
  );
  return pipe(
    videos,
    Array.map((row) => Object.assign(row, { partCount: parts.get(row.id) ?? NO_ROWS })),
  );
});
