import { runMain } from "@r_masseater/node-repo/node-main";
import { Match, pipe } from "effect";

import { cargo } from "#/shared/lib/bundled.ts";

/** @hime5 pod-rattle-plugin.bundle-command.task */
const task = pipe(
  Match.value(process.platform),
  Match.when("darwin", () => "bundle-universal-all"),
  Match.orElse(() => "bundle-all"),
);

export const runBundle = (): void => {
  runMain("pod-rattle-bundle")(cargo(["--package", "xtask", "--release", "--", task, "--release"]));
};
