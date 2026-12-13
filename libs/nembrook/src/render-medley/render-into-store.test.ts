import { expect, it } from "@effect/vitest";
import { Array as Arr, Effect, Layer, Option, pipe } from "effect";

import { chunkCacheMemory } from "#/api/index.test.support.ts";
import { ChunkCache, RenderedAudio, renderedAudioLayer } from "#/api/index.ts";
import { design, songs } from "#/render-medley/arrange.test.support.ts";

import { renderInto } from "./render-into-store.ts";
import type { StoreJob } from "./render-into-store.ts";

/** @hime5 nembrook.render-into-store.test.key */
const KEY = "design";

/** @hime5 nembrook.render-into-store.test.missing */
const MISSING = "no SoundFont at audio/medley-gm.sf2";

/** @hime5 nembrook.render-into-store.test.unknown */
const UNKNOWN = "unknown";

/** @hime5 nembrook.render-into-store.test.bank */
const BANK = Effect.fail(MISSING);

const job = (named: string): StoreJob => ({
  key: KEY,
  design: {
    ...design(),
    blocks: pipe(
      design().blocks,
      Arr.map((block) => ({
        layer: block.layer,
        song: named,
        srcBar: block.srcBar,
        bars: block.bars,
        at: block.at,
        shift: block.shift,
      })),
    ),
  },
  songs: Effect.succeed(songs()),
  bank: BANK,
});

it.layer(Layer.mergeAll(renderedAudioLayer, chunkCacheMemory))(
  "rendering a design into the store",
  (layered) => {
    layered.effect("tells which song has no data, before it needs a SoundFont", () =>
      Effect.gen(function* body() {
        const audio = yield* RenderedAudio;
        const chunks = yield* ChunkCache;
        const reason = yield* Effect.flip(renderInto({ audio, chunks })(job(UNKNOWN)));

        expect(reason).toContain("no song data for unknown");
      }),
    );

    layered.effect("passes on why the SoundFont is missing and keeps nothing to play", () =>
      Effect.gen(function* body() {
        const audio = yield* RenderedAudio;
        const chunks = yield* ChunkCache;
        const reason = yield* Effect.flip(renderInto({ audio, chunks })(job("first")));
        const kept = yield* audio.get(KEY);

        expect(reason).toBe(MISSING);
        expect(Option.isNone(kept)).toBe(true);
      }),
    );
  },
);
