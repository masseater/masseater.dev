import { DayViews, Platform, dayPath } from "@masseater.dev/nimado";
import { Access, Query, withHttpClient } from "@masseater.dev/plover";
import { Schema } from "effect";

import { DataUnavailable } from "./data-unavailable.ts";
import { STALE_TIME, loadJson } from "./load-json.ts";

/** @hime5 nimado.load-day.most-views */
const MOST_VIEWS = 200_000;

/** @stability experimental */
export class LoadDay extends Query.Service<LoadDay>()({
  access: Access.public,
  args: { platform: Platform, date: Schema.String },
  success: DayViews,
  maxItems: MOST_VIEWS,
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
