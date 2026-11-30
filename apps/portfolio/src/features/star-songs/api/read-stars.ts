import { Query } from "@effect/ui";
import { withHttpClient } from "@masseater.dev/effect-ui";
import { Effect } from "effect";
import type { HttpClient } from "effect/http";

import { StarsSchema } from "#/features/star-songs/model/star-state.ts";
import type { StarState } from "#/features/star-songs/model/star-state.ts";

import { StarTargetFields, fetchJson, starsRequest } from "./star-http.ts";
import type { StarTarget } from "./star-http.ts";
import { StarsUnavailable } from "./stars-unavailable.ts";

const readStars = (
  target: StarTarget,
): Effect.Effect<StarState, StarsUnavailable, HttpClient.HttpClient> =>
  fetchJson(StarsSchema)(starsRequest(target)).pipe(
    Effect.withSpan("stars.read", { attributes: target }),
  );

/** @stability experimental */
export class ReadStars extends Query.Service<ReadStars>()("portfolio/ReadStars", {
  args: StarTargetFields,
  success: StarsSchema,
  error: StarsUnavailable,
  staleTime: 0,
}) {
  public static readonly layer = this.toLayer(withHttpClient(readStars));
}
