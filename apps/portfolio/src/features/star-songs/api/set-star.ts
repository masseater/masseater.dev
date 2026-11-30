import { Command } from "@effect/ui";
import { withHttpClient } from "@masseater.dev/effect-ui";
import { Effect, Schema } from "effect";
import type { HttpClient } from "effect/http";

import { StarsSchema } from "#/features/star-songs/model/star-state.ts";
import type { StarState } from "#/features/star-songs/model/star-state.ts";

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
}) {
  public static readonly layer = this.toLayer(withHttpClient(setStar));
}
