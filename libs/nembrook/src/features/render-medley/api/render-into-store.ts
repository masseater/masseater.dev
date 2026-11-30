import { Array as Arr, Effect, Option } from "effect";
import type { BasicSoundBank } from "spessasynth_core";

import { SAMPLE_RATE, mixMedley } from "#/features/render-medley/api/synthesize.ts";
import { arrange } from "#/features/render-medley/model/arrange.ts";
import type { Arranged } from "#/features/render-medley/model/arrange.ts";
import type { Design } from "#/features/render-medley/model/design.ts";
import type { Songs } from "#/features/render-medley/model/sections.ts";
import type { RenderedAudioShape } from "#/shared/api/index.ts";

export interface StoreJob {
  readonly key: string;
  readonly design: Design;
  readonly songs: Effect.Effect<Songs, string>;
  readonly bank: Effect.Effect<BasicSoundBank, string>;
}

const mixedInto = Effect.fn("medley.mixedInto")(function* mixedInto(
  audio: RenderedAudioShape,
  job: Readonly<{ key: string; arranged: Arranged; bank: StoreJob["bank"] }>,
) {
  const bank = yield* job.bank;
  const { stereo } = yield* mixMedley(job.arranged.plan, bank, Option.none()).pipe(
    Effect.mapError((failure) => failure.reason),
  );
  const [left, right] = stereo;
  yield* audio.put({ key: job.key, audio: { sampleRate: SAMPLE_RATE, left, right } });
});

export const renderInto = (
  audio: RenderedAudioShape,
): ((
  job: StoreJob,
) => Effect.Effect<Readonly<{ key: string; problems: readonly string[] }>, string>) =>
  Effect.fn("medley.renderInto")(function* renderJob(job: StoreJob) {
    const songs = yield* job.songs;
    const arranged = yield* Effect.try({ try: () => arrange(job.design, songs), catch: String });
    const known = yield* audio.get(job.key);
    yield* Option.match(known, {
      onSome: () => Effect.void,
      onNone: () => mixedInto(audio, { key: job.key, arranged, bank: job.bank }),
    });
    return { key: job.key, problems: Arr.copy(arranged.problems) };
  });
