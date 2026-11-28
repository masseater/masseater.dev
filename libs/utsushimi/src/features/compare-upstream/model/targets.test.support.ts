import { Array as Arr, pipe } from "effect";

import { MODEL_NAMES } from "#/shared/config/index.ts";

import { POSES } from "./poses.test.support.ts";
import type { Target } from "./poses.test.support.ts";

export const TARGETS: readonly Target[] = pipe(
  MODEL_NAMES,
  Arr.flatMap((model) =>
    pipe(
      POSES,
      Arr.map((pose) => ({ model, pose })),
    ),
  ),
);
