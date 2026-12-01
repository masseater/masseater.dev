import { useQueries, useSuspenseQuery } from "@tanstack/react-query";
import { Array as Arr, identity, pipe } from "effect";

import { pickupQueries } from "#/entities/catalog/index.ts";
import type { SongDetail, VideoDetail } from "#/entities/catalog/index.ts";
import { statsQuery } from "#/pages/home/api/loader.ts";
import { usePickupRound } from "#/pages/home/model/pickup-round.ts";

const SLOT_COUNT = 2;

const slots = Arr.makeBy(SLOT_COUNT, identity);

export const usePickedVideos = (): readonly VideoDetail[] => {
  const { data: stats } = useSuspenseQuery(statsQuery);
  const round = usePickupRound();
  return useQueries({
    queries: pipe(
      slots,
      Arr.map((slot) => pickupQueries.video({ round, slot, last: stats.lastVideoId })),
    ),
    combine: (results) =>
      pipe(
        results,
        Arr.flatMap(({ data }) => Arr.fromNullishOr(data)),
      ),
  });
};

export const usePickedSongs = (): readonly SongDetail[] => {
  const { data: stats } = useSuspenseQuery(statsQuery);
  const round = usePickupRound();
  return useQueries({
    queries: pipe(
      slots,
      Arr.map((slot) => pickupQueries.song({ round, slot, last: stats.lastSongId })),
    ),
    combine: (results) =>
      pipe(
        results,
        Arr.flatMap(({ data }) => Arr.fromNullishOr(data)),
      ),
  });
};
