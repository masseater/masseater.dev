import { describe, expect, it } from "@effect/vitest";
import { Effect } from "effect";

import { captureFrame } from "#/compare-upstream/capture.test.support.ts";

import { compareFrames } from "./diff.test.support.ts";
import { portUrl, upstreamUrl } from "./poses.test.support.ts";
import { TARGETS } from "./targets.test.support.ts";
import { allowedRatio } from "./threshold.test.support.ts";

/** @hime5 utsushimi.compare.test.timeout-ms */
const TIMEOUT_MS = 120_000;

/** @hime5 utsushimi.compare.test.nothing */
const NOTHING = 0;

describe("the port against upstream", () => {
  it.live.each(TARGETS)(
    "draws $model $pose.id like upstream",
    (target) =>
      Effect.gen(function* compare() {
        const left = yield* captureFrame(upstreamUrl(target));
        const right = yield* captureFrame(portUrl(target));

        expect(right.width).toBe(left.width);
        expect(right.height).toBe(left.height);

        const difference = compareFrames({ left, right });

        expect(difference.covered).toBeGreaterThan(NOTHING);
        expect(difference.ratio).toBeLessThanOrEqual(allowedRatio(target));
      }),
    TIMEOUT_MS,
  );
});
