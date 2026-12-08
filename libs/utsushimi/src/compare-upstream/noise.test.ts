import { describe, expect, it } from "@effect/vitest";
import { Array as Arr, Effect, Record as Rec, Schema } from "effect";
import { server } from "vite-plus/test/browser";

import { captureFrame } from "#/compare-upstream/capture.test.support.ts";

import { compareFrames } from "./diff.test.support.ts";
import { upstreamUrl } from "./poses.test.support.ts";
import type { Target } from "./poses.test.support.ts";
import { TARGETS } from "./targets.test.support.ts";
import { NoiseText, noiseKey, recordedNoise } from "./threshold.test.support.ts";
import type { Noise } from "./threshold.test.support.ts";

/** @hime5 utsushimi.noise.test.noise-file */
const NOISE_FILE = "src/compare-upstream/noise.json";

/** @hime5 utsushimi.noise.test.recording */
const RECORDING = import.meta.env["VITE_RECORD_NOISE"] === "1";

/** @hime5 utsushimi.noise.test.timeout-ms */
const TIMEOUT_MS = 300_000;

/** @hime5 utsushimi.noise.test.record-timeout-ms */
const RECORD_TIMEOUT_MS = 5_400_000;

/** @hime5 utsushimi.noise.test.guarded-poses */
const GUARDED_POSES = 3;

/** @hime5 utsushimi.noise.test.sequential */
const SEQUENTIAL = 1;

const measure = Effect.fn("measure")(function* measure(target: Target) {
  const url = upstreamUrl(target);
  const left = yield* captureFrame(url);
  const right = yield* captureFrame(url);
  const { ratio, maxDelta } = compareFrames({ left, right });
  return { ratio, maxDelta };
});

const record = Effect.fn("record")(function* record() {
  const measured = yield* Effect.forEach(
    TARGETS,
    (target) =>
      Effect.map(measure(target), (noise): readonly [string, Noise] => [noiseKey(target), noise]),
    { concurrency: SEQUENTIAL },
  );
  const text = yield* Schema.encodeEffect(NoiseText)(Rec.fromEntries(measured));
  yield* Effect.promise(() => server.commands.writeFile(NOISE_FILE, text));
});

describe("upstream against upstream", () => {
  it.live.skipIf(!RECORDING)("records the noise of every pose", () => record(), RECORD_TIMEOUT_MS);

  describe.skipIf(RECORDING)("against the recorded noise", () => {
    it.live.each(Arr.take(TARGETS, GUARDED_POSES))(
      "stays within it",
      (target) =>
        Effect.gen(function* guard() {
          const live = yield* measure(target);

          expect(live.ratio).toBeLessThanOrEqual(recordedNoise(target).ratio);
        }),
      TIMEOUT_MS,
    );
  });
});
