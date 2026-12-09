import { Array as Arr, Effect, Option, pipe } from "effect";
import { Hex } from "effect/encoding";
import type { BasicSoundBank } from "spessasynth_core";

import type { ChunkCacheShape } from "#/api/index.ts";
import { buildMidi, midiBytes } from "#/render-medley/build-midi.ts";
import { MASTER_LIMITER, limit } from "#/render-medley/limiter.ts";
import type { Channel, Stereo } from "#/render-medley/limiter.ts";
import type { Plan } from "#/render-medley/plan.ts";
import { RenderFailed, renderWindow } from "#/render-medley/synthesize.ts";
import { HALF } from "#/render-medley/units.ts";
import { FADE, cutOf, sampleAt, timingOf, windowPlan, windowsOf } from "#/render-medley/windows.ts";
import type { Window } from "#/render-medley/windows.ts";

/** @hime5 nembrook.render-chunks.engine */
const ENGINE = "chunks-2";

/** @hime5 nembrook.render-chunks.none */
const NONE = 0;

/** @hime5 nembrook.render-chunks.one */
const ONE = 1;

/** @hime5 nembrook.render-chunks.sides */
const SIDES = [NONE, ONE] as const;

/** @hime5 nembrook.render-medley.render-chunks.chunked */
export interface Chunked {
  readonly stereo: Stereo;
  readonly built: number;
  readonly reused: number;
}

const withHeader = (header: string, bytes: Uint8Array): Uint8Array<ArrayBuffer> => {
  const head = new TextEncoder().encode(header);
  const whole = new Uint8Array(head.length + bytes.length);
  whole.set(head, NONE);
  whole.set(bytes, head.length);
  return whole;
};

const digest = (header: string, bytes: Uint8Array): Effect.Effect<string, RenderFailed> =>
  Effect.tryPromise({
    try: () => crypto.subtle.digest("SHA-256", withHeader(header, bytes)),
    catch: (cause) => RenderFailed.make({ reason: String(cause) }),
  }).pipe(Effect.map((hash) => Hex.encode(new Uint8Array(hash))));

const piece = ([left, right]: Stereo, skip: number, length: number): Stereo => [
  left.slice(skip, skip + length),
  right.slice(skip, skip + length),
];

/** @hime5 nembrook.render-medley.render-chunks.job */
export interface Job {
  readonly plan: Plan;
  readonly bank: Effect.Effect<BasicSoundBank, string>;
  readonly cache: ChunkCacheShape;
}

/** @hime5 nembrook.render-medley.render-chunks.made */
interface Made {
  readonly stereo: Stereo;
  readonly fresh: boolean;
  readonly at: number;
  readonly body: number;
}

const chunkOf = Effect.fn("medley.chunk")(function* chunkOf(job: Job, window: Window) {
  const part = windowPlan(job.plan, window);
  const cut = cutOf(job.plan, window);
  const at = sampleAt(job.plan, window.from);
  const bytes = midiBytes(buildMidi(part, Option.none(), timingOf(job.plan, window)));
  const key = yield* digest(`${ENGINE}:${cut.count}:${cut.skip}:${cut.length}:`, bytes);
  const known = yield* job.cache.get(key);
  return yield* Option.match(known, {
    onSome: (stereo): Effect.Effect<Made, RenderFailed> =>
      Effect.succeed({ stereo, fresh: false, at, body: cut.body }),
    onNone: () =>
      Effect.gen(function* render() {
        const bank = yield* job.bank.pipe(
          Effect.mapError((reason) => RenderFailed.make({ reason })),
        );
        const played = yield* renderWindow(bank, bytes, cut.count);
        const stereo = piece(played, cut.skip, cut.length);
        yield* job.cache.put(key, stereo);
        return { stereo, fresh: true, at, body: cut.body };
      }),
  });
});

const weight = (index: number): number =>
  HALF * (ONE - Math.cos((Math.PI * (index + HALF)) / FADE));

/** @hime5 nembrook.render-medley.render-chunks.seam */
interface Seam {
  readonly out: Channel;
  readonly later: Channel;
  readonly earlier: Channel;
}

const blend = (seam: Seam, at: number): void => {
  for (let index = NONE; index < FADE; index += ONE) {
    const mix = weight(index);
    seam.out[at + index] =
      mix * (seam.later[index] ?? NONE) + (ONE - mix) * (seam.earlier[index] ?? NONE);
  }
};

const endOf = (made: readonly Made[]): number =>
  pipe(
    Arr.last(made),
    Option.match({ onNone: () => NONE, onSome: (last) => last.at + last.stereo[NONE].length }),
  );

/** @hime5 nembrook.render-medley.render-chunks.slot */
interface Slot {
  readonly chunk: Made;
  readonly before: Option.Option<Made>;
  readonly last: boolean;
}

const place = (out: Stereo, slot: Slot): void => {
  const { chunk, before, last } = slot;
  for (const side of SIDES) {
    const mine = chunk.stereo[side];
    out[side].set(mine.subarray(NONE, chunk.body), chunk.at);
    if (Option.isSome(before)) {
      const earlier = before.value.stereo[side].subarray(before.value.body);
      blend({ out: out[side], later: mine, earlier }, chunk.at);
    }
    if (last) {
      out[side].set(mine.subarray(chunk.body), chunk.at + chunk.body);
    }
  }
};

const joined = (made: readonly Made[]): Stereo => {
  const end = endOf(made);
  const out: Stereo = [new Float32Array(end), new Float32Array(end)];
  for (const [index, chunk] of made.entries()) {
    place(out, { chunk, before: Arr.get(made, index - ONE), last: index === made.length - ONE });
  }
  return out;
};

export const mixChunked = (job: Job): Effect.Effect<Chunked, RenderFailed> =>
  Effect.gen(function* mixAll() {
    const made = yield* Effect.forEach(windowsOf(job.plan), (window) => chunkOf(job, window), {
      concurrency: ONE,
    });
    return {
      stereo: limit(joined(made), MASTER_LIMITER),
      built: pipe(
        made,
        Arr.filter(({ fresh }) => fresh),
      ).length,
      reused: pipe(
        made,
        Arr.filter(({ fresh }) => !fresh),
      ).length,
    };
  }).pipe(Effect.withSpan("medley.renderChunks"));
