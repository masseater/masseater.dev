import { Effect, Record as Rec } from "effect";

/** @hime5 daw-view.samples.mono */
const MONO = 1;

/** @hime5 daw-view.samples.first */
const FIRST = 0;

/** @hime5 daw-view.samples.none */
const NONE = 0;

/** @hime5 daw-view.samples.one */
const ONE = 1;

/** @hime5 daw-view.samples.concurrency */
const CONCURRENCY = 8;

/** @hime5 daw-view.samples */
export type Samples = Readonly<Record<string, Float32Array>>;

export interface SampleRequest<Failure, Requirements> {
  readonly urls: Readonly<Record<string, string>>;
  readonly sampleRate: number;
  readonly onProgress: (share: number) => void;
  readonly fetched: (url: string) => Effect.Effect<ArrayBuffer, Failure, Requirements>;
}

const decoded = (decoder: OfflineAudioContext, bytes: ArrayBuffer): Effect.Effect<Float32Array> =>
  Effect.map(
    Effect.promise(() => decoder.decodeAudioData(bytes)),
    (buffer) => new Float32Array(buffer.getChannelData(FIRST)),
  );

export const loadSamples = Effect.fn("samples.load")(function* loadSamples<Failure, Requirements>({
  urls,
  sampleRate,
  onProgress,
  fetched,
}: SampleRequest<Failure, Requirements>) {
  const entries = Rec.toEntries(urls);
  if (entries.length === NONE) {
    return Rec.empty<string, Float32Array>();
  }
  const decoder = new OfflineAudioContext(MONO, MONO, sampleRate);
  let done = NONE;
  const loaded = yield* Effect.forEach(
    entries,
    ([name, url]) =>
      Effect.gen(function* sample() {
        const bytes = yield* fetched(url);
        const data = yield* decoded(decoder, bytes);
        done += ONE;
        onProgress(done / entries.length);
        return [name, data] as const;
      }),
    { concurrency: CONCURRENCY },
  );
  return Rec.fromEntries(loaded);
});
