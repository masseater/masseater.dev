import { withHttpClient } from "@masseater.dev/effect-ui";
import { DayViews, Platform, dayPath } from "@masseater.dev/nimado";
import { Schema } from "effect";
import { Query } from "effect/ui";

import { DataUnavailable } from "./data-unavailable.ts";
import { STALE_TIME, loadJson } from "./load-json.ts";

/** @stability experimental */
export class LoadDay extends Query.Service<LoadDay>()("nimado/LoadDay", {
  args: { platform: Platform, date: Schema.String },
  success: DayViews,
  error: DataUnavailable,
  staleTime: STALE_TIME,
}) {}

/**
 * @hime5 nimado.load-day.load-day-layer
 * @stability experimental
 */
export const loadDayLayer = LoadDay.toLayer(
  withHttpClient((day: Readonly<{ platform: typeof Platform.Type; date: string }>) =>
    loadJson(DayViews)(dayPath(day)),
  ),
);
