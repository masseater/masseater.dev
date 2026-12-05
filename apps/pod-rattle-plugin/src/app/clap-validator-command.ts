import { runMain } from "@r_masseater/masseater-utils/node-main";
import { mustSucceed } from "@r_masseater/masseater-utils/process";
import { Effect, Path } from "effect";

import { CLAP, bundlesWith, repositoryRoot } from "#/shared/lib/bundled.ts";

export const runClapValidator = (): void => {
  runMain("pod-rattle-clap-validator")(
    Effect.gen(function* clapValidator() {
      const path = yield* Path.Path;
      const root = yield* repositoryRoot;
      const validator = path.join(
        root,
        "tools",
        "cargo-tools",
        "target",
        "release",
        "clap-validator",
      );
      const bundles = yield* bundlesWith(CLAP);
      yield* Effect.forEach(
        bundles,
        (bundle) => mustSucceed({ command: validator, args: ["validate", bundle] }),
        { concurrency: 1, discard: true },
      );
    }),
  );
};
