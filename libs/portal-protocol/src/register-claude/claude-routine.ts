import { Schema } from "effect";

/** @hime5 portal-protocol.claude-routine.schema */
export const ClaudeRoutineSchema = Schema.Struct({
  account: Schema.String.check(Schema.isPattern(/^[a-z0-9][a-z0-9-]*$/u)),
  triggerId: Schema.String.check(Schema.isPattern(/^trig_[0-9A-Za-z]+$/u)),
  token: Schema.String.check(Schema.isPattern(/^sk-ant-oat01-[0-9A-Za-z_-]+$/u)),
});

/** @hime5 portal-protocol.claude-routine.rpc */
export interface ClaudeRoutineRpc extends Rpc.WorkerEntrypointBranded {
  accounts: () => Promise<readonly string[]>;
  register: (routine: typeof ClaudeRoutineSchema.Type) => Promise<boolean>;
}
