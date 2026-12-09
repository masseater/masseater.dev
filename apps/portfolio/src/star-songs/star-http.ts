import { Effect, Option, Schema } from "effect";
import { HttpClient, HttpClientRequest, HttpClientResponse } from "effect/http";

import { site } from "#/config/index.ts";
import { CategorySchema } from "#/entry/index.ts";
import type { Category } from "#/entry/index.ts";

import { StarsUnavailable } from "./stars-unavailable.ts";

/**
 * @hime5 portfolio.star-songs.star-http.star-target
 * @stability experimental
 */
export type StarTarget = Readonly<{ category: Category; slug: string }>;

/**
 * @hime5 portfolio.star-http.star-target-fields
 * @stability experimental
 */
export const StarTargetFields = { category: CategorySchema, slug: Schema.String };

const urlOf = (path: string): string => `${globalThis.location.origin}${site.starsApiPath}/${path}`;

const targetUrl = ({ category, slug }: StarTarget): string =>
  urlOf(`${encodeURIComponent(category)}/${encodeURIComponent(slug)}`);

const unavailable = (): StarsUnavailable => StarsUnavailable.make({});

/** @stability experimental */
export const fetchJson =
  <Value>(schema: Schema.Codec<Value, unknown>) =>
  (
    request: HttpClientRequest.HttpClientRequest,
  ): Effect.Effect<Value, StarsUnavailable, HttpClient.HttpClient> =>
    HttpClient.execute(request).pipe(
      Effect.flatMap(HttpClientResponse.filterStatusOk),
      Effect.flatMap(HttpClientResponse.schemaBodyJson(schema)),
      Effect.mapError(unavailable),
    );

/** @stability experimental */
export const starsRequest = (target: StarTarget): HttpClientRequest.HttpClientRequest =>
  HttpClientRequest.get(targetUrl(target));

/** @stability experimental */
export const countsRequest = (category: Category): HttpClientRequest.HttpClientRequest =>
  HttpClientRequest.get(urlOf(encodeURIComponent(category)));

/** @stability experimental */
export const setRequest = (
  target: StarTarget,
  starred: boolean,
): HttpClientRequest.HttpClientRequest => {
  const url = targetUrl(target);
  return Option.match(
    Option.liftPredicate(url, () => starred),
    {
      onNone: () => HttpClientRequest.delete(url),
      onSome: HttpClientRequest.put,
    },
  );
};

/** @stability experimental */
export const onlyInBrowser = <Args>(args: Args): Args | undefined =>
  Option.getOrUndefined(Option.liftPredicate(args, () => !import.meta.env.SSR));
