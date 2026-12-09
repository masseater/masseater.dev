import { Effect } from "effect";

/** @hime5 portfolio.dance-stage.track.dance-track */
export type DanceTrack = Readonly<{
  fps: number;
  width: number;
  height: number;
  frames: readonly (readonly (readonly number[])[])[];
  audio: readonly (readonly number[])[];
  beats: readonly number[];
}>;

/** @hime5 portfolio.track.load-track */
export const loadTrack: Effect.Effect<DanceTrack> = Effect.promise(
  () => import("./generated/track.json"),
).pipe(Effect.map(({ default: track }): DanceTrack => track));
