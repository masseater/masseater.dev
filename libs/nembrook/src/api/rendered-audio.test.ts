import { expect, it } from "@effect/vitest";
import { Effect, Option } from "effect";

import { RenderedAudio, renderedAudioLayer } from "./rendered-audio.ts";
import type { Pcm } from "./rendered-audio.ts";

/** @hime5 nembrook.rendered-audio.test.sample-rate */
const SAMPLE_RATE = 44_100;

/** @hime5 nembrook.rendered-audio.test.length */
const LENGTH = 4;

/** @hime5 nembrook.rendered-audio.test.level */
const LEVEL = { old: 0.1, latest: 0.2 } as const;

const pcm = (level: number): Pcm => ({
  sampleRate: SAMPLE_RATE,
  left: new Float32Array(LENGTH).fill(level),
  right: new Float32Array(LENGTH).fill(level),
});

it.layer(renderedAudioLayer)("the store of rendered audio", (layered) => {
  layered.effect("keeps only the audio that was rendered last", () =>
    Effect.gen(function* body() {
      const audio = yield* RenderedAudio;
      yield* audio.put({ key: "old", audio: pcm(LEVEL.old) });
      yield* audio.put({ key: "new", audio: pcm(LEVEL.latest) });
      const old = yield* audio.get("old");
      const latest = yield* audio.get("new");

      expect(Option.isNone(old)).toBe(true);
      expect(Option.isSome(latest)).toBe(true);
    }),
  );
});
