import { Action } from "@masseater.dev/sts2-protocol";
import { Array as Arr, Schema, String as Str, pipe } from "effect";

/** @hime5 sts2-mcp.inputs.max-instances */
const MAX_INSTANCES = 4;

/** @hime5 sts2-mcp.inputs.min-instances */
export const MIN_INSTANCES = 1;

/** @hime5 sts2-mcp.inputs.host-instance */
const HOST_INSTANCE = 0;

/** @hime5 sts2-mcp.inputs.last-instance */
const LAST_INSTANCE = MAX_INSTANCES - MIN_INSTANCES;

/** @hime5 sts2-mcp.inputs.min-log-lines */
const MIN_LOG_LINES = 1;

/** @hime5 sts2-mcp.inputs.max-log-lines */
const MAX_LOG_LINES = 2000;

/** @hime5 sts2-mcp.inputs.default-log-lines */
export const DEFAULT_LOG_LINES = 200;

/** @hime5 sts2-mcp.inputs.default-ref */
export const DEFAULT_REF = "main";

/** @hime5 sts2-mcp.inputs.instance-range */
const InstanceRange = Schema.isBetween({ minimum: HOST_INSTANCE, maximum: LAST_INSTANCE });

/** @hime5 sts2-mcp.inputs.instance */
const Instance = Schema.Int.check(InstanceRange).annotate({
  description:
    "0 is the host, or the only game when one is running. 1 and above join the host in co-op.",
});

/** @hime5 sts2-mcp.inputs.instance-count */
const InstanceCount = Schema.Int.check(
  Schema.isBetween({ minimum: MIN_INSTANCES, maximum: MAX_INSTANCES }),
).annotate({
  description:
    "How many games to run. With 2 or more, they join the same co-op run on this VM. Defaults to 1.",
});

/** @hime5 sts2-mcp.inputs.log-lines */
const LogLines = Schema.Int.check(
  Schema.isBetween({ minimum: MIN_LOG_LINES, maximum: MAX_LOG_LINES }),
).annotate({ description: "How many lines to return from the end. Defaults to 200." });

/** @hime5 sts2-mcp.inputs.letters */
const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";

/** @hime5 sts2-mcp.inputs.digits */
const DIGITS = "0123456789";

/** @hime5 sts2-mcp.inputs.ref-marks */
const REF_MARKS = "._/-";

/** @hime5 sts2-mcp.inputs.first-character */
const FIRST_CHARACTER = 1;

const madeOf =
  (allowed: string) =>
  (text: string): boolean =>
    Str.isNonEmpty(text) &&
    pipe(
      Arr.fromIterable(text),
      Arr.every((character) => Str.includes(character)(allowed)),
    );

const isModName = (name: string): boolean =>
  madeOf(LETTERS)(Str.takeLeft(name, FIRST_CHARACTER)) && madeOf(`${LETTERS}${DIGITS}`)(name);

/** @hime5 sts2-mcp.inputs.mod-name */
const ModName = Schema.String.check(
  Schema.makeFilter(isModName, { description: "a letter followed by letters and digits" }),
);

/** @hime5 sts2-mcp.inputs.mods */
const Mods = Schema.Array(ModName).annotate({
  description:
    "Names of the mods under apps/sts2-mods/mods to install besides AgentBridge. Defaults to the ones already installed.",
});

/** @hime5 sts2-mcp.inputs.git-ref */
const GitRef = Schema.String.check(
  Schema.makeFilter(madeOf(`${LETTERS}${DIGITS}${REF_MARKS}`), {
    description: "letters, digits, dots, underscores, slashes and hyphens",
  }),
).annotate({
  description:
    "The branch or commit to build, pushed to origin first. Defaults to the one already installed, or main on a fresh VM.",
});

/** @hime5 sts2-mcp.inputs.start-input */
const StartInput = Schema.Struct({
  ref: Schema.optionalKey(GitRef),
  mods: Schema.optionalKey(Mods),
  instances: Schema.optionalKey(InstanceCount),
});

/** @hime5 sts2-mcp.inputs.instance-input */
const InstanceInput = Schema.Struct({ instance: Schema.optionalKey(Instance) });

/** @hime5 sts2-mcp.inputs.shot-input */
const ShotInput = Schema.Struct({
  instance: Schema.optionalKey(
    Instance.annotate({
      description:
        "The game instance to capture. Omit it to capture the whole VM desktop, which shows crashes and several windows at once.",
    }),
  ),
});

/** @hime5 sts2-mcp.inputs.act-input */
const ActInput = Schema.Struct({ instance: Schema.optionalKey(Instance), action: Action });

/** @hime5 sts2-mcp.inputs.logs-input */
const LogsInput = Schema.Struct({
  instance: Schema.optionalKey(Instance),
  lines: Schema.optionalKey(LogLines),
});

/** @hime5 sts2-mcp.inputs.empty-input */
const EmptyInput = Schema.Struct({});

/** @hime5 sts2-mcp.inputs.start-schema */
export const START_SCHEMA = StartInput.pipe(
  Schema.toStandardSchemaV1,
  Schema.toStandardJSONSchemaV1,
);

/** @hime5 sts2-mcp.inputs.instance-schema */
export const INSTANCE_SCHEMA = InstanceInput.pipe(
  Schema.toStandardSchemaV1,
  Schema.toStandardJSONSchemaV1,
);

/** @hime5 sts2-mcp.inputs.shot-schema */
export const SHOT_SCHEMA = ShotInput.pipe(Schema.toStandardSchemaV1, Schema.toStandardJSONSchemaV1);

/** @hime5 sts2-mcp.inputs.act-schema */
export const ACT_SCHEMA = ActInput.pipe(Schema.toStandardSchemaV1, Schema.toStandardJSONSchemaV1);

/** @hime5 sts2-mcp.inputs.logs-schema */
export const LOGS_SCHEMA = LogsInput.pipe(Schema.toStandardSchemaV1, Schema.toStandardJSONSchemaV1);

/** @hime5 sts2-mcp.inputs.empty-schema */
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
