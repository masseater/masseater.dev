import { expect, it } from "@effect/vitest";
import { Effect, Option } from "effect";

import { BARS, design, songs } from "#/features/render-medley/model/arrange.test.support.ts";
import { RenderedAudio } from "#/shared/api/index.ts";

import { renderInto } from "./render-into-store.ts";
import type { StoreJob } from "./render-into-store.ts";

const KEY = "design";
const MISSING = "no SoundFont at audio/medley-gm.sf2";
const END = 9;

const BANK = Effect.fail(MISSING);

const job = (bars: number): StoreJob => ({
  key: KEY,
  design: { ...design(), bars },
  songs: Effect.succeed(songs()),
  bank: BANK,
});

it.layer(RenderedAudio.layer)("rendering a design into the store", (layered) => {
  layered.effect(
    "tells which section does not run into the next one, before it needs a SoundFont",
    () =>
      Effect.gen(function* body() {
        const audio = yield* RenderedAudio;
        const reason = yield* Effect.flip(renderInto(audio)(job(END)));
        expect(reason).toContain("ends at");
      }),
  );

  layered.effect("passes on why the SoundFont is missing and keeps nothing to play", () =>
    Effect.gen(function* body() {
      const audio = yield* RenderedAudio;
      const reason = yield* Effect.flip(renderInto(audio)(job(BARS)));
      const kept = yield* audio.get(KEY);
      expect(reason).toBe(MISSING);
      expect(Option.isNone(kept)).toBe(true);
    }),
  );
});
