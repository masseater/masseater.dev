import { withHttpClient } from "@masseater.dev/effect-ui";
import { Effect, Schema } from "effect";
import type { HttpClient } from "effect/http";
import { Command } from "effect/ui";

import { StarsSchema } from "#/star-songs/star-state.ts";
import type { StarState } from "#/star-songs/star-state.ts";

import { StarTargetFields, fetchJson, setRequest } from "./star-http.ts";
import type { StarTarget } from "./star-http.ts";
import { StarsUnavailable } from "./stars-unavailable.ts";

const setStar = ({
  starred,
  ...target
}: StarTarget & Readonly<{ starred: boolean }>): Effect.Effect<
  StarState,
  StarsUnavailable,
  HttpClient.HttpClient
> =>
  fetchJson(StarsSchema)(setRequest(target, starred)).pipe(
    Effect.withSpan("stars.set", { attributes: { ...target, starred } }),
  );

/** @stability experimental */
export class SetStar extends Command.Service<SetStar>()("portfolio/SetStar", {
  args: { ...StarTargetFields, starred: Schema.Boolean },
  success: StarsSchema,
  error: StarsUnavailable,
  mode: "switch",
}) {}

/**
 * @hime5 portfolio.set-star.set-star-layer
 * @stability experimental
 */
export const setStarLayer = SetStar.toLayer(withHttpClient(setStar));
