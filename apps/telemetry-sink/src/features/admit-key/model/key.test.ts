import { describe, expect, it } from "@effect/vitest";
import { Effect } from "effect";

import { admits, sha256 } from "./key.ts";

/** @hime5 telemetry-sink.key.test.abc-sha256 */
const ABC_SHA256 = "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad";

/** @hime5 telemetry-sink.key.test.origin */
const ORIGIN = "https://example.com";

const withKey = (header: string): Request =>
  new Request(ORIGIN, { headers: { authorization: header } });

describe("admits", () => {
  it.effect("hashes with SHA-256", () =>
    Effect.gen(function* hashes() {
      const digest = yield* sha256("abc");

      expect(digest).toBe(ABC_SHA256);
    }),
  );

  it.effect("admits only a bearer key whose digest matches", () =>
    Effect.gen(function* admitsBearer() {
      const right = yield* admits(withKey("Bearer abc"), ABC_SHA256);
      const wrong = yield* admits(withKey("Bearer abd"), ABC_SHA256);
      const basic = yield* admits(withKey("Basic abc"), ABC_SHA256);
      const none = yield* admits(new Request(ORIGIN), ABC_SHA256);

      expect([right, wrong, basic, none]).toStrictEqual([true, false, false, false]);
    }),
  );
});
