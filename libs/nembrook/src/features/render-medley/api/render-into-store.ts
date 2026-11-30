import { Array as Arr, Effect, Option } from "effect";
import type { BasicSoundBank } from "spessasynth_core";

import { mixChunked } from "#/features/render-medley/api/render-chunks.ts";
import { arrange } from "#/features/render-medley/model/arrange.ts";
import type { Design } from "#/features/render-medley/model/design.ts";
import type { Plan } from "#/features/render-medley/model/plan.ts";
import { rollOf } from "#/features/render-medley/model/roll.ts";
import type { Roll } from "#/features/render-medley/model/roll.ts";
import type { Songs } from "#/features/render-medley/model/sections.ts";
import { SAMPLE_RATE } from "#/features/render-medley/model/units.ts";
import type { ChunkCacheShape, RenderedAudioShape } from "#/shared/api/index.ts";

export interface StoreJob {
  readonly key: string;
  readonly design: Design;
  readonly songs: Effect.Effect<Songs, string>;
  readonly bank: Effect.Effect<BasicSoundBank, string>;
}

export interface Stores {
  readonly audio: RenderedAudioShape;
  readonly chunks: ChunkCacheShape;
}

export interface Rendered {
  readonly key: string;
  readonly problems: readonly string[];
  readonly built: number;
  readonly reused: number;
  readonly roll: readonly Roll[];
}

const NONE = 0;

const mixed = (
  stores: Stores,
  job: StoreJob,
  plan: Plan,
): Effect.Effect<Pick<Rendered, "built" | "reused">, string> =>
  Effect.gen(function* mix() {
    const { stereo, built, reused } = yield* mixChunked({
      plan,
      bank: job.bank,
      cache: stores.chunks,
    }).pipe(Effect.mapError((failure) => failure.reason));
    const [left, right] = stereo;
    yield* stores.audio.put({ key: job.key, audio: { sampleRate: SAMPLE_RATE, left, right } });
    return { built, reused };
  });

export const renderInto = (stores: Stores): ((job: StoreJob) => Effect.Effect<Rendered, string>) =>
  Effect.fn("medley.renderInto")(function* renderJob(job: StoreJob) {
    const songs = yield* job.songs;
    const { plan, problems } = yield* Effect.try({
      try: () => arrange(job.design, songs),
      catch: String,
    });
    const known = yield* stores.audio.get(job.key);
    const counts = yield* Option.match(known, {
      onSome: () => Effect.succeed({ built: NONE, reused: NONE }),
      onNone: () => mixed(stores, job, plan),
    });
    return { key: job.key, problems: Arr.copy(problems), roll: rollOf(plan), ...counts };
  });
