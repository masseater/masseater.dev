import { queryOptions } from "@tanstack/react-query";
import type { QueryClient } from "@tanstack/react-query";
import { Effect, Random, Schema, pipe } from "effect";

import type { SongDetail, VideoDetail } from "#/entities/catalog/model/published.ts";

import { publishedQueries } from "./published-queries.ts";
import type { PublishedKey, PublishedQuery } from "./published-queries.ts";

const REDRAWS = 12;

const FIRST_ID = 1;

const taggedError = Schema.TaggedError;

class NotPublished extends taggedError<NotPublished, { readonly brand: unique symbol }>()(
  "NotPublished",
  { cause: Schema.Unknown },
) {}

export type Draw = Readonly<{ round: number; slot: number; last: number }>;

const drawFrom = <Data>(
  client: QueryClient,
  last: number,
  queryOf: (id: number) => PublishedQuery<Data>,
): Promise<Data> =>
  pipe(
    Random.nextIntBetween(FIRST_ID, last),
    Effect.flatMap((id) =>
      Effect.tryPromise({
        try: () => client.query(queryOf(id)),
        catch: (cause) => NotPublished.make({ cause }),
      }),
    ),
    Effect.retry({ times: REDRAWS }),
    Effect.runPromise,
  );

const keyOf = (kind: string, { round, slot, last }: Draw): PublishedKey => [
  "pickup",
  kind,
  round.toString(),
  slot.toString(),
  last.toString(),
];

export const pickupQueries = {
  video: (draw: Draw): PublishedQuery<VideoDetail> =>
    queryOptions({
      queryKey: keyOf("video", draw),
      queryFn: ({ client }) => drawFrom(client, draw.last, publishedQueries.video),
      staleTime: Number.POSITIVE_INFINITY,
      retry: false,
    }),
  song: (draw: Draw): PublishedQuery<SongDetail> =>
    queryOptions({
      queryKey: keyOf("song", draw),
      queryFn: ({ client }) => drawFrom(client, draw.last, publishedQueries.song),
      staleTime: Number.POSITIVE_INFINITY,
      retry: false,
    }),
};
