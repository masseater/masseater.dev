import { Action } from "@masseater.dev/sts2-protocol";
import { Schema } from "effect";

const MAX_INSTANCES = 4;
export const MIN_INSTANCES = 1;
const HOST_INSTANCE = 0;
const LAST_INSTANCE = MAX_INSTANCES - MIN_INSTANCES;
const MIN_LOG_LINES = 1;
const MAX_LOG_LINES = 2000;
export const DEFAULT_LOG_LINES = 200;
export const DEFAULT_REF = "main";

const InstanceRange = Schema.isBetween({ minimum: HOST_INSTANCE, maximum: LAST_INSTANCE });

const Instance = Schema.Int.check(InstanceRange).annotate({
  description:
    "0 is the host, or the only game when one is running. 1 and above join the host in co-op.",
});

const InstanceCount = Schema.Int.check(
  Schema.isBetween({ minimum: MIN_INSTANCES, maximum: MAX_INSTANCES }),
).annotate({
  description:
    "How many games to run. With 2 or more, they join the same co-op run on this VM. Defaults to 1.",
});

const LogLines = Schema.Int.check(
  Schema.isBetween({ minimum: MIN_LOG_LINES, maximum: MAX_LOG_LINES }),
).annotate({ description: "How many lines to return from the end. Defaults to 200." });

const ModName = Schema.String.check(Schema.isPattern(/^[A-Za-z][A-Za-z0-9]*$/u));

const Mods = Schema.Array(ModName).annotate({
  description:
    "Names of the mods under apps/sts2-mods/mods to install besides AgentBridge. Defaults to the ones already installed.",
});

const GitRef = Schema.String.check(Schema.isPattern(/^[A-Za-z0-9._/-]+$/u)).annotate({
  description:
    "The branch or commit to build, pushed to origin first. Defaults to the one already installed, or main on a fresh VM.",
});

const StartInput = Schema.Struct({
  ref: Schema.optionalKey(GitRef),
  mods: Schema.optionalKey(Mods),
  instances: Schema.optionalKey(InstanceCount),
});

const InstanceInput = Schema.Struct({ instance: Schema.optionalKey(Instance) });

const ShotInput = Schema.Struct({
  instance: Schema.optionalKey(
    Instance.annotate({
      description:
        "The game instance to capture. Omit it to capture the whole VM desktop, which shows crashes and several windows at once.",
    }),
  ),
});

const ActInput = Schema.Struct({ instance: Schema.optionalKey(Instance), action: Action });

const LogsInput = Schema.Struct({
  instance: Schema.optionalKey(Instance),
  lines: Schema.optionalKey(LogLines),
});

const EmptyInput = Schema.Struct({});

export const START_SCHEMA = StartInput.pipe(
  Schema.toStandardSchemaV1,
  Schema.toStandardJSONSchemaV1,
);

export const INSTANCE_SCHEMA = InstanceInput.pipe(
  Schema.toStandardSchemaV1,
  Schema.toStandardJSONSchemaV1,
);

export const SHOT_SCHEMA = ShotInput.pipe(Schema.toStandardSchemaV1, Schema.toStandardJSONSchemaV1);

export const ACT_SCHEMA = ActInput.pipe(Schema.toStandardSchemaV1, Schema.toStandardJSONSchemaV1);

export const LOGS_SCHEMA = LogsInput.pipe(Schema.toStandardSchemaV1, Schema.toStandardJSONSchemaV1);

export const EMPTY_SCHEMA = EmptyInput.pipe(
  Schema.toStandardSchemaV1,
  Schema.toStandardJSONSchemaV1,
);

export type StartRequest = typeof StartInput.Type;

export type InstanceRequest = typeof InstanceInput.Type;

export type ShotRequest = typeof ShotInput.Type;

export type ActRequest = typeof ActInput.Type;

export type LogsRequest = typeof LogsInput.Type;

export const instanceOf = (instance: number | undefined): number => instance ?? HOST_INSTANCE;
