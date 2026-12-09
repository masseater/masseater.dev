import { Schema } from "effect";

import { Outcomes } from "#/outcome/index.ts";

/** @hime5 three-twelve.last-run.missing */
const Missing = Schema.Array(Schema.Literals(["token", "audio"]));

/** @hime5 three-twelve.last-run.last-run */
const LastRun = Schema.Union([
  Schema.Struct({ status: Schema.Literal("notReady"), at: Schema.Finite, missing: Missing }),
  Schema.Struct({ status: Schema.Literal("done"), at: Schema.Finite, outcomes: Outcomes }),
  Schema.Struct({
    status: Schema.Literal("late"),
    at: Schema.Finite,
    lateBy: Schema.Finite,
    outcomes: Outcomes,
  }),
  Schema.Struct({ status: Schema.Literal("failed"), at: Schema.Finite, reason: Schema.String }),
]);

export type LastRunValue = typeof LastRun.Type;
