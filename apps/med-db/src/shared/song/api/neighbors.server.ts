import { Array as Arr, Effect, HashSet, Option, pipe } from "effect";

import { fromCatalog } from "#/shared/catalog/index.server.ts";
import type { CatalogData } from "#/shared/catalog/index.server.ts";
import type { Catalog, PartRow } from "#/shared/catalog/index.ts";
import { neighborsOf } from "#/shared/song/lib/neighbors.ts";
import type { Neighbors, SiblingPart } from "#/shared/song/lib/neighbors.ts";

/** @hime5 med-db.neighbors.server.none */
const NONE: readonly PartRow[] = [];

const timed = (part: PartRow): boolean => part.startSec !== null && part.endSec !== null;

const partsIn = (parts: ReadonlyMap<number, readonly PartRow[]>, id: number): readonly PartRow[] =>
  Option.getOrElse(Option.fromUndefinedOr(parts.get(id)), () => NONE);

const orderedOf = (catalog: Catalog, videoId: number): boolean =>
  pipe(
    Option.fromUndefinedOr(catalog.video.get(videoId)),
    Option.exists(({ partsOrdered }) => partsOrdered),
  );

const siblingOf =
  (catalog: Catalog) =>
  (part: PartRow): readonly SiblingPart[] =>
    pipe(
      Option.fromNullOr(part.songId),
      Option.flatMapNullishOr((songId) => catalog.song.get(songId)),
      Option.map((song) => ({
        videoId: part.videoId,
        position: part.position,
        songId: song.id,
        title: song.title,
        startSec: Option.fromNullOr(part.startSec),
        endSec: Option.fromNullOr(part.endSec),
      })),
      Option.toArray,
    );

const neighborsIn =
  (songId: number) =>
  (catalog: Catalog): Neighbors => {
    const used = pipe(
      partsIn(catalog.partsOfSong, songId),
      Arr.filter((part) => orderedOf(catalog, part.videoId) || timed(part)),
      Arr.map(({ videoId }) => videoId),
      Arr.dedupe,
    );
    const siblings = pipe(
      used,
      Arr.flatMap((videoId) => partsIn(catalog.partsOfVideo, videoId)),
      Arr.flatMap(siblingOf(catalog)),
    );
    const ordered = pipe(
      used,
      Arr.filter((videoId) => orderedOf(catalog, videoId)),
      HashSet.fromIterable,
    );
    return neighborsOf(songId, ordered, siblings);
  };

export const songNeighbors = (songId: number): Effect.Effect<Neighbors, never, CatalogData> =>
  fromCatalog(neighborsIn(songId)).pipe(Effect.withSpan("catalog.song.neighbors"));
