import { UiSchema } from "@effect/ui";
import { Schema } from "effect";

/** @stability experimental */
export const Clip = UiSchema.TaggedEnum({
  Cut: {
    url: Schema.String,
    sec: Schema.Finite,
    seconds: Schema.Finite,
    tempo: Schema.Finite,
    shift: Schema.Int,
    at: Schema.Finite,
    gain: Schema.Finite,
  },
  File: { url: Schema.String },
  Rendered: { key: Schema.String, from: Schema.Finite },
});

export type AnyClip = typeof Clip.Type;

/** @stability experimental */
export const Playback = UiSchema.TaggedEnum({
  Idle: {},
  Rendering: { id: Schema.String, done: Schema.Int, all: Schema.Int },
  Playing: { id: Schema.String, seconds: Schema.Finite },
});

export type AnyPlayback = typeof Playback.Type;

/** @stability experimental */
export const isActive = ({
  playback,
  id,
}: Readonly<{ playback: AnyPlayback; id: string }>): boolean =>
  Playback.match(playback, {
    Idle: () => false,
    Rendering: (rendering) => rendering.id === id,
    Playing: (playing) => playing.id === id,
  });
