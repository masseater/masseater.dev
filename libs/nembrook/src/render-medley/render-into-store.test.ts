import { expect, it } from "@effect/vitest";
import { Array as Arr, Effect, Layer, Option, pipe } from "effect";

import { ChunkCache, RenderedAudio, renderedAudioLayer } from "#/api/index.ts";
import type { ChunkCacheShape } from "#/api/index.ts";
import type { SongData } from "#/song/index.ts";

import type { Design } from "./design.ts";
import { BARS, ROOTS, SONG_KEYS } from "./medley.test.fixture.ts";
import { renderInto } from "./render-into-store.ts";
import type { StoreJob } from "./render-into-store.ts";

/** @hime5 nembrook.render-into-store.test.samples */
type Samples = Option.Option.Value<Effect.Success<ReturnType<ChunkCacheShape["get"]>>>;

/** @hime5 nembrook.render-into-store.test.none */
const NONE = 0;

/** @hime5 nembrook.render-into-store.test.memory-keep */
const MEMORY_KEEP = 48;

const inMemory = (): ChunkCacheShape => {
  const kept = new Map<string, Samples>();
  return {
    get: (key) => Effect.sync(() => Option.fromNullishOr(kept.get(key))),
    put: (key, samples) =>
      Effect.sync(() => {
        kept.delete(key);
        kept.set(key, samples);
        for (const old of pipe(
          [...kept.keys()],
          Arr.take(Math.max(NONE, kept.size - MEMORY_KEEP)),
        )) {
          kept.delete(old);
        }
      }),
  };
};

/** @hime5 nembrook.render-into-store.test.chunk-cache-memory */
const chunkCacheMemory = Layer.sync(ChunkCache, inMemory);

const design = (): Design => ({
  bpm: 170,
  bars: BARS,
  blocks: [
    { layer: 0, song: "first", srcBar: 0, bars: 4, at: 0, shift: 0 },
    { layer: 0, song: "second", srcBar: 8, bars: 4, at: 4, shift: -2 },
    { layer: 1, song: "third", srcBar: 16, bars: 4, at: 2, shift: 3 },
  ],
});

const songs = (): ReadonlyMap<string, SongData> =>
  new Map(
    pipe(
      SONG_KEYS,
      Arr.map((key) => [key, tune({ key, root: ROOTS[key] })] as const),
    ),
  );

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
