import { runMain } from "@r_masseater/masseater-utils/node-main";
import { mustSucceed } from "@r_masseater/masseater-utils/process";
import { Array as Arr, Effect } from "effect";

import { CLAP, VST3, bundlesWith } from "#/shared/lib/bundled.ts";

const sign = (bundle: string): ReturnType<typeof mustSucceed> =>
  mustSucceed({ command: "codesign", args: ["--force", "--deep", "--sign", "-", bundle] });

export const runCodesign = (): void => {
  runMain("pod-rattle-codesign")(
    Effect.gen(function* codesign() {
      const vst3 = yield* bundlesWith(VST3);
      const clap = yield* bundlesWith(CLAP);
      yield* Effect.forEach(Arr.appendAll(vst3, clap), sign, { concurrency: 1, discard: true });
    }),
  );
};
