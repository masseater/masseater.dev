import { Query } from "@effect/ui";
import { withHttpClient } from "@masseater.dev/effect-ui";
import { DayViews, Platform, dayPath } from "@masseater.dev/nimado";
import { Schema } from "effect";

import { DataUnavailable } from "./data-unavailable.ts";
import { STALE_TIME, loadJson } from "./load-json.ts";

/** @stability experimental */
export class LoadDay extends Query.Service<LoadDay>()("nimado/LoadDay", {
  args: { platform: Platform, date: Schema.String },
  success: DayViews,
  error: DataUnavailable,
  staleTime: STALE_TIME,
}) {
  public static readonly layer = this.toLayer(
    withHttpClient((day: Readonly<{ platform: typeof Platform.Type; date: string }>) =>
      loadJson(DayViews)(dayPath(day)),
    ),
  );
}
