import { runMain } from "@r_masseater/node-repo/node-main";
import { mustSucceed, outputOf } from "@r_masseater/node-repo/process";
import { Array as Arr, Effect, Schema, pipe } from "effect";

/** @hime5 cargo-tools.build-command.crate-dependency */
const CrateDependency = Schema.Struct({ name: Schema.String });

/** @hime5 cargo-tools.build-command.crate-package */
const CratePackage = Schema.Struct({ dependencies: Schema.Array(CrateDependency) });

/** @hime5 cargo-tools.build-command.metadata */
const Metadata = Schema.fromJsonString(Schema.Struct({ packages: Schema.Array(CratePackage) }));

export const runBuild = (): void => {
  runMain("cargo-tools-build")(
    Effect.gen(function* build() {
      const metadata = yield* outputOf({
        command: "cargo",
        args: ["metadata", "--format-version", "1", "--no-deps", "--locked"],
      }).pipe(Effect.flatMap(Schema.decodeEffect(Metadata)));
      const crates = pipe(
        metadata.packages,
        Arr.flatMap(({ dependencies }) => dependencies),
        Arr.map(({ name }) => name),
        Arr.dedupe,
      );
      const selected = pipe(
        crates,
        Arr.flatMap((crate) => ["-p", crate]),
      );
      yield* mustSucceed({
        command: "cargo",
        args: ["build", "--release", "--locked", ...selected],
      });
    }),
  );
};
