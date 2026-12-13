import { Context, Effect, Layer, Option } from "effect";

/** @hime5 nembrook.api.rendered-audio.pcm */
export interface Pcm {
  readonly sampleRate: number;
  readonly left: Float32Array<ArrayBuffer>;
  readonly right: Float32Array<ArrayBuffer>;
}

/** @hime5 nembrook.api.rendered-audio.rendered-audio-shape */
export interface RenderedAudioShape {
  readonly put: (entry: Readonly<{ key: string; audio: Pcm }>) => Effect.Effect<void>;
  readonly get: (key: string) => Effect.Effect<Option.Option<Pcm>>;
}

export class RenderedAudio extends Context.Service<RenderedAudio, RenderedAudioShape>()(
  "@masseater.dev/nembrook/api/rendered-audio/RenderedAudio",
) {}

/** @hime5 nembrook.api.rendered-audio.rendered-audio-layer */
export const renderedAudioLayer = Layer.sync(RenderedAudio, (): RenderedAudioShape => {
  const latest = new Map<string, Pcm>();
  return {
    put: ({ key, audio }) =>
      Effect.sync(() => {
        latest.clear();
        latest.set(key, audio);
      }),
    get: (key) => Effect.sync(() => Option.fromNullishOr(latest.get(key))),
  };
});
