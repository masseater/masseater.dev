import { Context, Effect, Layer, Option } from "effect";

export interface Pcm {
  readonly sampleRate: number;
  readonly left: Float32Array<ArrayBuffer>;
  readonly right: Float32Array<ArrayBuffer>;
}

export interface RenderedAudioShape {
  readonly put: (entry: Readonly<{ key: string; audio: Pcm }>) => Effect.Effect<void>;
  readonly get: (key: string) => Effect.Effect<Option.Option<Pcm>>;
}

export class RenderedAudio extends Context.Service<RenderedAudio, RenderedAudioShape>()(
  "@masseater.dev/nembrook/shared/api/rendered-audio/RenderedAudio",
) {
  public static readonly layer = Layer.sync(RenderedAudio, (): RenderedAudioShape => {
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
}
