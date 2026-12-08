import { runMain } from "@r_masseater/masseater-utils/node-main";
import { mustSucceed, outputOf } from "@r_masseater/masseater-utils/process";
import { Array as Arr, Effect, Schema, pipe } from "effect";

const CrateDependency = Schema.Struct({ name: Schema.String });

const CratePackage = Schema.Struct({ dependencies: Schema.Array(CrateDependency) });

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
