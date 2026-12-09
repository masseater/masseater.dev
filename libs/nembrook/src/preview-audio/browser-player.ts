import {
  Array as Arr,
  Cache,
  Duration,
  Effect,
  Exit,
  FiberHandle,
  Order,
  SubscriptionRef,
  pipe,
} from "effect";
import type { Scope } from "effect";
import { HttpClient } from "effect/http";

import { RenderedAudio } from "#/api/index.ts";
import type { Pcm, RenderedAudioShape } from "#/api/index.ts";
import { cutSamples } from "#/preview-audio/dsp.ts";
import type { Cut } from "#/preview-audio/dsp.ts";
import { Clip, Playback, isActive } from "#/preview-audio/playback.ts";
import type { AnyClip, AnyPlayback, PlayRequest, PlayerShape } from "#/preview-audio/playback.ts";

/** @hime5 nembrook.browser-player.none */
const NONE = 0;

/** @hime5 nembrook.browser-player.one */
const ONE = 1;

/** @hime5 nembrook.browser-player.mono */
const MONO = 1;

/** @hime5 nembrook.browser-player.stereo */
const STEREO = 2;

/** @hime5 nembrook.browser-player.kept */
const KEPT = 96;

/** @hime5 nembrook.browser-player.seconds */
const SECONDS = { lead: 0.12, tail: 0.2 } as const;

/** @hime5 nembrook.browser-player.limiter */
const LIMITER = {
  threshold: -4,
  knee: 2,
  ratio: 16,
  attack: 0.002,
  release: 0.12,
  gain: 0.8,
} as const;

/** @hime5 nembrook.preview-audio.browser-player.output */
interface Output {
  readonly context: AudioContext;
  readonly bus: GainNode;
}

/** @hime5 nembrook.preview-audio.browser-player.piece */
interface Piece {
  readonly url: string;
  readonly cut: Cut;
}

/** @hime5 nembrook.preview-audio.browser-player.sound */
interface Sound {
  readonly buffer: AudioBuffer;
  readonly rate: number;
  readonly at: number;
  readonly gain: number;
  readonly offset: number;
}

/** @hime5 nembrook.preview-audio.browser-player.deck */
interface Deck {
  readonly state: SubscriptionRef.SubscriptionRef<AnyPlayback>;
  readonly output: Effect.Effect<Output>;
  readonly files: Cache.Cache<string, AudioBuffer, string>;
  readonly pieces: Cache.Cache<Piece, AudioBuffer, string>;
  readonly store: RenderedAudioShape;
}

const limiterOf = (context: AudioContext): DynamicsCompressorNode => {
  const limiter = context.createDynamicsCompressor();
  limiter.threshold.value = LIMITER.threshold;
  limiter.knee.value = LIMITER.knee;
  limiter.ratio.value = LIMITER.ratio;
  limiter.attack.value = LIMITER.attack;
  limiter.release.value = LIMITER.release;
  return limiter;
};

const openOutput = (): Output => {
  const context = new AudioContext();
  const bus = context.createGain();
  bus.gain.value = LIMITER.gain;
  bus.connect(limiterOf(context)).connect(context.destination);
  return { context, bus };
};

const kept = <Value>(exit: Exit.Exit<Value, string>): Duration.Duration => {
  if (Exit.isSuccess(exit)) {
    return Duration.infinity;
  }
  return Duration.zero;
};

/** @hime5 nembrook.browser-player.cached */
const CACHED = { capacity: KEPT, timeToLive: kept } as const;

const bufferOf = ({ context }: Output, samples: Float32Array<ArrayBuffer>): AudioBuffer => {
  const buffer = context.createBuffer(MONO, samples.length, context.sampleRate);
  buffer.copyToChannel(samples, NONE);
  return buffer;
};

const endOf = (sound: Sound): number =>
  sound.at + (sound.buffer.duration - sound.offset) / sound.rate;

const started = (output: Output, sounds: readonly Sound[]): readonly AudioBufferSourceNode[] => {
  const from = output.context.currentTime + SECONDS.lead;
  return pipe(
    sounds,
    Arr.map((sound) => {
      const source = output.context.createBufferSource();
      const gain = output.context.createGain();
      source.buffer = sound.buffer;
      source.playbackRate.value = sound.rate;
      gain.gain.value = sound.gain;
      source.connect(gain).connect(output.bus);
      source.start(from + sound.at, sound.offset);
      return source;
    }),
  );
};

const stopped = (sources: readonly AudioBufferSourceNode[]): void => {
  for (const source of sources) {
    source.stop();
  }
};

const lengthOf = (sounds: readonly Sound[]): number =>
  pipe(sounds, Arr.map(endOf), Arr.append(NONE), Arr.max(Order.Number));

/** @hime5 nembrook.preview-audio.browser-player.client */
type Client = HttpClient.HttpClient;

const decodedFrom = (
  output: Effect.Effect<Output>,
  client: Client,
): ((url: string) => Effect.Effect<AudioBuffer, string>) =>
  Effect.fnUntraced(function* decode(url: string) {
    const { context } = yield* output;
    const response = yield* Effect.mapError(client.get(url), String);
    const bytes = yield* Effect.mapError(response.arrayBuffer, String);
    return yield* Effect.tryPromise({ try: () => context.decodeAudioData(bytes), catch: String });
  });

const cutFrom = ({
  output,
  files,
}: Pick<Deck, "files" | "output">): ((piece: Piece) => Effect.Effect<AudioBuffer, string>) =>
  Effect.fnUntraced(function* render({ url, cut }: Piece) {
    const found = yield* output;
    const file = yield* Cache.get(files, url);
    const data = file.getChannelData(NONE);
    return bufferOf(found, cutSamples({ data, sampleRate: file.sampleRate, cut }));
  });

const pcmBuffer = ({ context }: Output, pcm: Pcm): AudioBuffer => {
  const buffer = context.createBuffer(STEREO, pcm.left.length, pcm.sampleRate);
  buffer.copyToChannel(pcm.left, NONE);
  buffer.copyToChannel(pcm.right, ONE);
  return buffer;
};

/** @hime5 nembrook.browser-player.open-deck */
const openDeck = Effect.gen(function* open() {
  const http = yield* HttpClient.HttpClient;
  const store = yield* RenderedAudio;
  const state = yield* SubscriptionRef.make<AnyPlayback>(Playback.Idle());
  const output = yield* Effect.cached(Effect.sync(openOutput));
  const files = yield* Cache.makeWith(decodedFrom(output, HttpClient.filterStatusOk(http)), CACHED);
  const pieces = yield* Cache.makeWith(cutFrom({ output, files }), CACHED);
  return { state, output, files, pieces, store } satisfies Deck;
});

const soundOf = ({
  files,
  pieces,
  output,
  store,
}: Deck): ((clip: AnyClip) => Effect.Effect<Sound, string>) =>
  Clip.match({
    Cut: ({ url, sec, seconds, tempo, shift, at, gain }) =>
      Cache.get(pieces, { url, cut: { sec, seconds, tempo, shift } }).pipe(
        Effect.map((buffer): Sound => ({ buffer, rate: tempo, at, gain, offset: NONE })),
      ),
    File: ({ url }) =>
      Cache.get(files, url).pipe(
        Effect.map((buffer): Sound => ({ buffer, rate: ONE, at: NONE, gain: ONE, offset: NONE })),
      ),
    Rendered: ({ key, from }) =>
      Effect.gen(function* findRendered() {
        const found = yield* store.get(key);
        const pcm = yield* Effect.fromOption(found).pipe(
          Effect.mapError(() => "the rendered audio is gone"),
        );
        const context = yield* output;
        return { buffer: pcmBuffer(context, pcm), rate: ONE, at: NONE, gain: ONE, offset: from };
      }),
  });

const rendered = (deck: Deck, { id, clips }: PlayRequest): Effect.Effect<Sound[], string> => {
  const render = soundOf(deck);
  return Effect.forEach(
    clips,
    (clip, index) => {
      const progress = Playback.Rendering({ id, done: index + ONE, all: clips.length });
      return render(clip).pipe(
        Effect.tap(() => SubscriptionRef.set(deck.state, progress)),
        Effect.tap(() => Effect.sleep(Duration.millis(ONE))),
      );
    },
    { concurrency: 1 },
  );
};

const played = (deck: Deck, request: PlayRequest): Effect.Effect<void, string, Scope.Scope> =>
  Effect.gen(function* play() {
    const { id, clips } = request;
    const found = yield* deck.output;
    yield* Effect.tryPromise({ try: () => found.context.resume(), catch: String });
    yield* SubscriptionRef.set(
      deck.state,
      Playback.Rendering({ id, done: NONE, all: clips.length }),
    );
    const sounds = yield* rendered(deck, request);
    yield* Effect.acquireRelease(
      Effect.sync(() => started(found, sounds)),
      (sources) =>
        Effect.sync(() => {
          stopped(sources);
        }),
    );
    const seconds = lengthOf(sounds);
    yield* SubscriptionRef.set(deck.state, Playback.Playing({ id, seconds }));
    yield* Effect.sleep(Duration.seconds(seconds + SECONDS.lead + SECONDS.tail));
  });

/** @hime5 nembrook.preview-audio.browser-player.transport */
interface Transport {
  readonly deck: Deck;
  readonly stop: Effect.Effect<void>;
  readonly start: (request: PlayRequest) => Effect.Effect<void>;
}

const toggled = ({ deck, stop, start }: Transport): PlayerShape["toggle"] =>
  Effect.fnUntraced(function* toggle(request: PlayRequest) {
    const playback = yield* SubscriptionRef.get(deck.state);
    const wanted = !isActive({ playback, id: request.id });
    const playable = Arr.isReadonlyArrayNonEmpty(request.clips);
    yield* stop;
    if (wanted && playable) {
      yield* start(request);
    }
  });

/**
 * @hime5 nembrook.browser-player.browser-player
 * @stability experimental
 */
export const browserPlayer: Effect.Effect<
  PlayerShape,
  never,
  HttpClient.HttpClient | RenderedAudio | Scope.Scope
> = Effect.gen(function* build() {
  const deck = yield* openDeck;
  const current = yield* FiberHandle.make();
  const stop = FiberHandle.clear(current);
  const idle = SubscriptionRef.set(deck.state, Playback.Idle());
  const start = (request: PlayRequest): Effect.Effect<void> =>
    played(deck, request).pipe(
      Effect.scoped,
      Effect.ignore({ log: "Warn", message: "the preview could not play" }),
      Effect.ensuring(idle),
      FiberHandle.run(current),
      Effect.asVoid,
    );
  const toggle = toggled({ deck, stop, start });
  return { stop, toggle, changes: SubscriptionRef.changes(deck.state) };
});
