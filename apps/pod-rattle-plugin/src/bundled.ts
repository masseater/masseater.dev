import { mustSucceed, outputOf } from "@r_masseater/node-repo/process";
import { Array as Arr, Effect, FileSystem, Order, Path, String as Str, pipe } from "effect";

/**
 * @hime5 pod-rattle-plugin.bundled.repository-root
 * @internal
 */
export const repositoryRoot = outputOf({ command: "git", args: ["rev-parse", "--show-toplevel"] });

/**
 * @hime5 pod-rattle-plugin.bundled.vst3
 * @internal
 */
export const VST3 = ".vst3";
/**
 * @hime5 pod-rattle-plugin.bundled.clap
 * @internal
 */
export const CLAP = ".clap";

/**
 * @hime5 pod-rattle-plugin.bundled.bundled-directory
 * @internal
 */
export const bundledDirectory = Effect.gen(function* bundledDirectory() {
  const path = yield* Path.Path;
  const root = yield* repositoryRoot;
  return path.join(root, "target", "bundled");
});

/** @internal */
export const bundlesWith = Effect.fn("bundled.bundlesWith")(function* bundlesWith(
  extension: string,
) {
  const fileSystem = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const directory = yield* bundledDirectory;
  const names = yield* fileSystem.readDirectory(directory);
  const matching = pipe(names, Arr.filter(Str.endsWith(extension)));
  const bundles = Arr.sort(matching, Order.String);
  return pipe(
    bundles,
    Arr.map((name) => path.join(directory, name)),
  );
});

/** @internal */
export const cargo = (args: readonly string[]): ReturnType<typeof mustSucceed> =>
  mustSucceed({ command: "cargo", args: ["run", ...args] });
