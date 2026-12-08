import { describe, expect, it } from "@effect/vitest";
import { Array as Arr, Effect, pipe } from "effect";
import { FetchHttpClient } from "effect/http";

import { MODEL_NAMES } from "#/config/index.ts";

import { loadAvatar } from "./load.ts";

/** @hime5 utsushimi.load.test.nothing */
const NOTHING = 0;

/** @hime5 utsushimi.load.test.timeout-ms */
const TIMEOUT_MS = 60_000;

describe("loading a bundled model", () => {
  it.layer(FetchHttpClient.layer)((layered) => {
    layered.effect.each(MODEL_NAMES)(
      "decodes %s and loads every part",
      (name) =>
        Effect.gen(function* load() {
          const avatar = yield* loadAvatar({ assets: "/upstream/", name });
          const names = new Set(
            pipe(
              avatar.spec.layers,
              Arr.map((layer) => layer.name),
            ),
          );

          expect(avatar.spec.layers.length).toBeGreaterThan(NOTHING);
          expect(avatar.pictures.size).toBe(names.size);
          expect(avatar.spec.keyEye).toBeDefined();
        }),
      TIMEOUT_MS,
    );
  });
});
