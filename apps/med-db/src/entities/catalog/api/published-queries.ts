import { queryOptions } from "@tanstack/react-query";
import type { QueryKeyWithDataTag, UnusedSkipTokenOptions } from "@tanstack/react-query";
import { notFound } from "@tanstack/react-router";
import type { Schema } from "effect";
import { Effect, ManagedRuntime } from "effect";
import { FetchHttpClient, HttpClient, HttpClientResponse } from "effect/http";

import {
  HomeDataJson,
  PersonDetailJson,
  PersonSummariesJson,
  SongDetailJson,
  SongSummariesJson,
  VideoDetailJson,
  VideoSummariesJson,
  publishedData,
} from "#/entities/catalog/model/published.ts";
import type { PersonDetail, SongDetail, VideoDetail } from "#/entities/catalog/model/published.ts";

const PUBLISH_INTERVAL_MS = 60_000;

const runtime = ManagedRuntime.make(FetchHttpClient.layer);

export type PublishedKey = string[];

export type PublishedQuery<Data> = UnusedSkipTokenOptions<Data, Error, Data, PublishedKey> &
  QueryKeyWithDataTag<PublishedKey, Data>;

const decoded = <Data, Encoded>(
  schema: Schema.Codec<Data, Encoded>,
): ((response: HttpClientResponse.HttpClientResponse) => Effect.Effect<Data, unknown>) => {
  const body = HttpClientResponse.schemaBodyJson(schema);
  return HttpClientResponse.matchStatus({
    "2xx": body,
    404: () => Effect.die(notFound()),
    orElse: (response) => Effect.die(response.status),
  });
};

const fetchPublished =
  <Data, Encoded>(schema: Schema.Codec<Data, Encoded>) =>
  (path: string): Promise<Data> => {
    const request = HttpClient.get(new URL(path, globalThis.location.origin));
    const read = decoded(schema);
    return runtime.runPromise(request.pipe(Effect.flatMap(read), Effect.orDie));
  };

const published = <Data, Encoded>(
  schema: Schema.Codec<Data, Encoded>,
  path: string,
): PublishedQuery<Data> => {
  const fetching = fetchPublished(schema);
  return queryOptions({
    queryKey: ["published", path],
    queryFn: () => fetching(path),
    staleTime: PUBLISH_INTERVAL_MS,
  });
};

export const publishedQueries = {
  home: published(HomeDataJson, publishedData.home),
  videos: published(VideoSummariesJson, publishedData.videos),
  songs: published(SongSummariesJson, publishedData.songs),
  people: published(PersonSummariesJson, publishedData.people),
  video: (id: number): PublishedQuery<VideoDetail> =>
    published(VideoDetailJson, publishedData.video(id)),
  song: (id: number): PublishedQuery<SongDetail> =>
    published(SongDetailJson, publishedData.song(id)),
  person: (id: number): PublishedQuery<PersonDetail> =>
    published(PersonDetailJson, publishedData.person(id)),
};
