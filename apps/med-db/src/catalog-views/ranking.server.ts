import { Array as Arr, Effect, Order, pipe, String as Str } from "effect";

import type { VideoSummary } from "#/catalog-views/published.ts";
import { songSummaries, videoSummaries } from "#/catalog-views/summaries.ts";
import { fromCatalog } from "#/catalog/index.server.ts";
import type { CatalogData } from "#/catalog/index.server.ts";
import type { Catalog } from "#/catalog/index.ts";

/** @hime5 med-db.ranking.server.none */
const NONE = 0;

/** @hime5 med-db.ranking.server.ranked-song */
export type RankedSong = Readonly<{ id: number; title: string; useCount: number }>;

export type RankedVideo = Pick<
  VideoSummary,
  "id" | "title" | "kind" | "thumbnailUrl" | "partCount"
>;

const byParts = Order.combine<VideoSummary>(
  Order.flip(Order.mapInput(Order.Number, ({ partCount }: VideoSummary) => partCount)),
  Order.combine<VideoSummary>(
    Order.mapInput(Str.Order, ({ title }: VideoSummary) => title),
    Order.mapInput(Order.Number, ({ id }: VideoSummary) => id),
  ),
);

const songRanking =
  (limit: number) =>
  (catalog: Catalog): readonly RankedSong[] =>
    pipe(
      songSummaries(catalog),
      Arr.filter(({ useCount }) => useCount > NONE),
      Arr.take(limit),
      Arr.map(({ id, title, useCount }) => ({ id, title, useCount })),
    );

const videoRanking =
  (limit: number) =>
  (catalog: Catalog): readonly RankedVideo[] => {
    const used = pipe(
      videoSummaries(catalog),
      Arr.filter(({ partCount }) => partCount > NONE),
    );
    return pipe(
      Arr.sort(used, byParts),
      Arr.take(limit),
      Arr.map(({ id, title, kind, thumbnailUrl, partCount }) => ({
        id,
        title,
        kind,
        thumbnailUrl,
        partCount,
      })),
    );
  };

export const rankSongs = (
  limit: number,
): Effect.Effect<readonly RankedSong[], never, CatalogData> =>
  fromCatalog(songRanking(limit)).pipe(Effect.withSpan("catalog.ranking.songs"));

export const rankVideos = (
  limit: number,
): Effect.Effect<readonly RankedVideo[], never, CatalogData> =>
  fromCatalog(videoRanking(limit)).pipe(Effect.withSpan("catalog.ranking.videos"));
