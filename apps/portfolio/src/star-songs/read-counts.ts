import { withHttpClient } from "@masseater.dev/effect-ui";
import { Effect } from "effect";
import type { HttpClient } from "effect/http";
import { Query } from "effect/ui";

import { CategorySchema } from "#/entry/index.ts";
import type { Category } from "#/entry/index.ts";
import { CountsSchema } from "#/star-songs/star-state.ts";
import type { CountsState } from "#/star-songs/star-state.ts";

import { countsRequest, fetchJson } from "./star-http.ts";
import { StarsUnavailable } from "./stars-unavailable.ts";

const readCounts = ({
  category,
}: Readonly<{ category: Category }>): Effect.Effect<
  CountsState,
  StarsUnavailable,
  HttpClient.HttpClient
> =>
  fetchJson(CountsSchema)(countsRequest(category)).pipe(
    Effect.withSpan("stars.counts", { attributes: { category } }),
  );

/** @stability experimental */
export class ReadCounts extends Query.Service<ReadCounts>()("portfolio/ReadCounts", {
  args: { category: CategorySchema },
  success: CountsSchema,
  error: StarsUnavailable,
  staleTime: 0,
}) {}

/**
 * @hime5 portfolio.read-counts.read-counts-layer
 * @stability experimental
 */
export const readCountsLayer = ReadCounts.toLayer(withHttpClient(readCounts));
