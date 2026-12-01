import { and, eq, inArray, isNotNull, or } from "drizzle-orm";
import { Array as Arr, Effect, HashSet, Option, pipe } from "effect";

import { neighborsOf } from "#/entities/song/lib/neighbors.ts";
import type { Neighbors, SiblingPart } from "#/entities/song/lib/neighbors.ts";
import { fromCatalog } from "#/shared/db/index.server.ts";
import type { CatalogDb } from "#/shared/db/index.server.ts";
import { part, song, video } from "#/shared/db/index.ts";

const PARAMS_PER_QUERY = 90;

const TIMED = and(isNotNull(part.startSec), isNotNull(part.endSec));

const ORDERED_OR_TIMED = or(eq(video.partsOrdered, true), TIMED);

type UsedVideo = Readonly<{ videoId: number; ordered: boolean }>;

type Row = Readonly<{
  videoId: number;
  position: number;
  songId: number | null;
  title: string;
  startSec: number | null;
  endSec: number | null;
}>;

const usedVideos = (songId: number): Effect.Effect<readonly UsedVideo[], never, CatalogDb> =>
  fromCatalog((db) =>
    db
      .select({ videoId: part.videoId, ordered: video.partsOrdered })
      .from(part)
      .innerJoin(video, eq(video.id, part.videoId))
      .where(and(eq(part.songId, songId), ORDERED_OR_TIMED))
      .groupBy(part.videoId),
  );

const partsOfVideos = (
  videoIds: readonly number[],
): Effect.Effect<readonly Row[], never, CatalogDb> =>
  fromCatalog((db) =>
    db
      .select({
        videoId: part.videoId,
        position: part.position,
        songId: part.songId,
        title: song.title,
        startSec: part.startSec,
        endSec: part.endSec,
      })
      .from(part)
      .innerJoin(song, eq(song.id, part.songId))
      .where(inArray(part.videoId, [...videoIds])),
  );

const withSong = ({ songId, startSec, endSec, ...rest }: Row): readonly SiblingPart[] =>
  pipe(
    Option.fromNullOr(songId),
    Option.map((id) => ({
      ...rest,
      songId: id,
      startSec: Option.fromNullOr(startSec),
      endSec: Option.fromNullOr(endSec),
    })),
    Option.toArray,
  );

const orderedIds = (used: readonly UsedVideo[]): HashSet.HashSet<number> =>
  pipe(
    used,
    Arr.filter(({ ordered }) => ordered),
    Arr.map(({ videoId }) => videoId),
    HashSet.fromIterable,
  );

export const songNeighbors = Effect.fn("catalog.song.neighbors")(function* songNeighbors(
  songId: number,
): Effect.fn.Return<Neighbors, never, CatalogDb> {
  const used = yield* usedVideos(songId);
  const chunks = pipe(
    used,
    Arr.map(({ videoId }) => videoId),
    Arr.chunksOf(PARAMS_PER_QUERY),
  );
  const rows = yield* Effect.forEach(chunks, partsOfVideos, { concurrency: 1 });
  return neighborsOf(songId, orderedIds(used), Arr.flatMap(Arr.flatten(rows), withSong));
});
