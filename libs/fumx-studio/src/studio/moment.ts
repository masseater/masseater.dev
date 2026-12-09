import { Schema } from "effect";

import type { Grid } from "./timing.ts";

/** @hime5 fumx-studio.studio.moment.at-schema */
export const AtSchema = Schema.Union([
  Schema.Struct({ bar: Schema.Finite, step: Schema.Finite }),
  Schema.Struct({ seconds: Schema.Finite }),
]);

export type At = typeof AtSchema.Type;

export const timeOf =
  (grid: Grid) =>
  (at: At): number => {
    if ("seconds" in at) {
      return at.seconds;
    }
    return grid.at(at.bar, at.step);
  };
