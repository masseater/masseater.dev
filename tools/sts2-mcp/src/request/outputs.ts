import { ActionResult, GameState } from "@masseater.dev/sts2-protocol";
import { Schema } from "effect";

/** @hime5 sts2-mcp.outputs.guest-output-schema */
const GuestOutput = Schema.Struct({
  exitCode: Schema.Int,
  output: Schema.String.annotate({ description: "What the script printed." }),
});

/** @hime5 sts2-mcp.outputs.act-output-schema */
const ActOutput = Schema.Struct({
  result: ActionResult,
  state: GameState.annotate({ description: "The state after the screen settled." }),
});

/** @hime5 sts2-mcp.outputs.started */
const Started = Schema.Struct({
  instance: Schema.Int,
  port: Schema.Int,
  scene: Schema.String,
});

/** @hime5 sts2-mcp.outputs.start-output-schema */
const StartOutput = Schema.Struct({
  deployed: Schema.Boolean.annotate({
    description: "True when the mods were built again because the ref or mods differed.",
  }),
  instances: Schema.Array(Started),
  output: Schema.String,
});

/** @hime5 sts2-mcp.outputs.state-output */
export const STATE_OUTPUT = GameState.pipe(
  Schema.toStandardSchemaV1,
  Schema.toStandardJSONSchemaV1,
);

/** @hime5 sts2-mcp.outputs.act-output */
export const ACT_OUTPUT = ActOutput.pipe(Schema.toStandardSchemaV1, Schema.toStandardJSONSchemaV1);

/** @hime5 sts2-mcp.outputs.guest-output */
export const GUEST_OUTPUT = GuestOutput.pipe(
  Schema.toStandardSchemaV1,
  Schema.toStandardJSONSchemaV1,
);

/** @hime5 sts2-mcp.outputs.start-output */
export const START_OUTPUT = StartOutput.pipe(
  Schema.toStandardSchemaV1,
  Schema.toStandardJSONSchemaV1,
);
