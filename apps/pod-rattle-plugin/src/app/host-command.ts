import { runMain } from "@r_masseater/masseater-utils/node-main";
import { Effect } from "effect";

import { VST3, bundlesWith, cargo } from "#/shared/lib/bundled.ts";

const render = (bundle: string): ReturnType<typeof cargo> =>
  cargo(["--package", "pod-rattle-host", "--release", "--", bundle, "release-reports/host"]);

export const runHost = (): void => {
  runMain("pod-rattle-host")(
    Effect.gen(function* host() {
      const bundles = yield* bundlesWith(VST3);
      yield* Effect.forEach(bundles, render, { concurrency: 1, discard: true });
    }),
  );
};
