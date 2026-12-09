import type { MixPlayer, PlayerSetup } from "@masseater.dev/daw-view/worklet";
import { Array as Arr, Match, Schema, pipe } from "effect";

import { playerFor } from "#/live/index.ts";
import type { Mastering } from "#/live/index.ts";
import { clipped, curveAt } from "#/studio/index.ts";

/** @hime5 fumx-studio.player.silent */
const SILENT = 0;

/** @hime5 fumx-studio.player.one */
const ONE = 1;

/** @hime5 fumx-studio.play-song.player.stage-schema */
const StageSchema = Schema.Union([
  Schema.Struct({
    kind: Schema.Literal("gain"),
    curve: Schema.instanceOf(Float32Array),
    every: Schema.Finite,
  }),
  Schema.Struct({ kind: Schema.Literal("clip"), threshold: Schema.Finite, knee: Schema.Finite }),
]);

type Stage = typeof StageSchema.Type;

/** @hime5 fumx-studio.play-song.player.live-init-schema */
export const LiveInitSchema = Schema.Struct({
  frames: Schema.Finite,
  tracks: Schema.Finite,
  stages: Schema.Array(StageSchema),
});

export type LiveInit = typeof LiveInitSchema.Type;

const initOf = Schema.decodeUnknownOption(LiveInitSchema);

/** @hime5 fumx-studio.player.empty */
const EMPTY: LiveInit = { frames: SILENT, tracks: SILENT, stages: [] };

/** @hime5 fumx-studio.play-song.player.step */
type Step = (value: number, at: number) => number;

const stepOf = (stage: Stage): Step =>
  Match.value(stage).pipe(
    Match.discriminatorsExhaustive("kind")({
      gain: ({ curve, every }): Step => {
        const level = curveAt({ curve, every });
        return (value, at) => value * level(at);
      },
      clip: (knee): Step => {
        const clip = clipped(knee);
        return (value) => clip(value);
      },
    }),
  );

const masteredInto = (init: LiveInit): Mastering => {
  const steps = pipe(init.stages, Arr.map(stepOf));
  return (channel, [position, end]) => {
    for (let frame = SILENT; frame < end; frame += ONE) {
      let value = channel[frame] ?? SILENT;
      for (const step of steps) {
        value = step(value, position + frame);
      }
      channel[frame] = value;
    }
  };
};

export const playerOf: (setup: PlayerSetup) => MixPlayer = playerFor({
  decoded: initOf,
  empty: EMPTY,
  mastering: masteredInto,
});
