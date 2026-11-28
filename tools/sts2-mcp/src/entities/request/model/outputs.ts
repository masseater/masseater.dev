import { ActionResult, GameState } from "@masseater.dev/sts2-protocol";
import { Schema } from "effect";

const GuestOutput = Schema.Struct({
  exitCode: Schema.Int,
  output: Schema.String.annotate({ description: "What the script printed." }),
});

const ActOutput = Schema.Struct({
  result: ActionResult,
  state: GameState.annotate({ description: "The state after the screen settled." }),
});

const Started = Schema.Struct({
  instance: Schema.Int,
  port: Schema.Int,
  scene: Schema.String,
});

const StartOutput = Schema.Struct({
  deployed: Schema.Boolean.annotate({
    description: "True when the mods were built again because the ref or mods differed.",
  }),
  instances: Schema.Array(Started),
  output: Schema.String,
});

export const STATE_OUTPUT = GameState.pipe(
  Schema.toStandardSchemaV1,
  Schema.toStandardJSONSchemaV1,
);

export const ACT_OUTPUT = ActOutput.pipe(Schema.toStandardSchemaV1, Schema.toStandardJSONSchemaV1);

export const GUEST_OUTPUT = GuestOutput.pipe(
  Schema.toStandardSchemaV1,
  Schema.toStandardJSONSchemaV1,
);

export const START_OUTPUT = StartOutput.pipe(
  Schema.toStandardSchemaV1,
  Schema.toStandardJSONSchemaV1,
);
