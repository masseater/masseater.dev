import { Array as Arr, Duration, Effect, Option, Record, Redacted, Schema, pipe } from "effect";
import type { HttpClient, HttpClientError } from "effect/http";

import { getJson } from "#/api/index.ts";

/** @hime5 nimado-collect.youtube.endpoint */
const ENDPOINT = "https://www.googleapis.com/youtube/v3/videos";

/** @hime5 nimado-collect.youtube.youtube-batch */
export const YOUTUBE_BATCH = 50;

/** @hime5 nimado-collect.youtube.backoff-seconds */
const BACKOFF_SECONDS = 5;

/** @hime5 nimado-collect.youtube.backoff */
const BACKOFF = Duration.seconds(BACKOFF_SECONDS);

/** @hime5 nimado-collect.youtube.statistics */
const Statistics = Schema.Struct({ viewCount: Schema.optionalKey(Schema.FiniteFromString) });

/** @hime5 nimado-collect.youtube.item */
const Item = Schema.Struct({ id: Schema.String, statistics: Schema.optionalKey(Statistics) });

/** @hime5 nimado-collect.youtube.videos-response */
const VideosResponse = Schema.Struct({ items: Item.pipe(Schema.Array, Schema.optionalKey) });

type ItemValue = typeof Item.Type;
/** @hime5 nimado-collect.youtube.failure */
type Failure = HttpClientError.HttpClientError | Schema.SchemaError;

const countOf = ({ id, statistics }: ItemValue): readonly (readonly [string, number])[] =>
  pipe(
    Option.fromNullishOr(statistics),
    Option.flatMap(({ viewCount }) => Option.fromNullishOr(viewCount)),
    Option.map((views) => [id, views] as const),
    Option.toArray,
  );

const fetchBatch =
  (key: Redacted.Redacted) =>
  (
    ids: readonly string[],
  ): Effect.Effect<readonly (readonly [string, number])[], Failure, HttpClient.HttpClient> =>
    getJson({
      codec: VideosResponse,
      url: ENDPOINT,
      backoff: BACKOFF,
      params: {
        part: "statistics",
        id: Arr.join(ids, ","),
        fields: "items(id,statistics(viewCount))",
        key: Redacted.value(key),
      },
    }).pipe(Effect.map(({ items }) => pipe(items ?? [], Arr.flatMap(countOf))));

/** @internal */
export const fetchYoutubeViews = Effect.fn("youtube.views")(function* youtubeViews({
  key,
  ids,
}: Readonly<{ key: Redacted.Redacted; ids: readonly string[] }>) {
  const batches = yield* Effect.forEach(Arr.chunksOf(ids, YOUTUBE_BATCH), fetchBatch(key), {
    concurrency: 1,
  });
  return Record.fromEntries(Arr.flatten(batches));
});
