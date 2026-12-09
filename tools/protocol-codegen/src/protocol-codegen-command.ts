import { runMain } from "@r_masseater/node-repo/node-main";
import { Effect, FileSystem, Path, Schema } from "effect";
import { Command, Flag } from "effect/cli";

import { sts2 } from "#/generate-bindings/index.ts";

/** @hime5 protocol-codegen.protocol-codegen-command.sts2-output */
const STS2_OUTPUT = "../../apps/sts2-mods/mods/AgentBridge/AgentBridgeCode/Protocol.g.cs";

const taggedError = Schema.TaggedError;

class StaleProtocol extends taggedError<StaleProtocol, { readonly brand: unique symbol }>()(
  "StaleProtocol",
  { path: Schema.String },
) {}

/** @hime5 protocol-codegen.protocol-codegen-command.output */
type Output = Readonly<{ path: string; source: string }>;

const write = Effect.fn("write")(function* write({ path: output, source }: Output) {
  const fileSystem = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  yield* fileSystem.makeDirectory(path.dirname(output), { recursive: true });
  yield* fileSystem.writeFileString(output, source);
});

const verify = Effect.fn("verify")(function* verify({ path: output, source }: Output) {
  const fileSystem = yield* FileSystem.FileSystem;
  yield* Effect.filterOrFail(
    fileSystem.readFileString(output),
    (current) => current === source,
    () => StaleProtocol.make({ path: output }),
  );
});

/** @hime5 protocol-codegen.protocol-codegen-command.command */
const command = Command.make(
  "protocol-codegen",
  { check: Flag.Boolean("check").pipe(Flag.withDefault(false)) },
  ({ check }) =>
    Effect.gen(function* codegen() {
      const sts2Source = yield* sts2();
      const outputs: readonly Output[] = [{ path: STS2_OUTPUT, source: sts2Source }];
      if (check) {
        return yield* Effect.forEach(outputs, verify, { concurrency: 1, discard: true });
      }
      return yield* Effect.forEach(outputs, write, { concurrency: 1, discard: true });
    }),
);

export const runProtocolCodegen = (): void => {
  command.pipe(Command.run({ version: "0.0.0" }), runMain("protocol-codegen"));
};
