import { reasonOf } from "@r_masseater/quinvaro";
import { Duration, Effect, Option } from "effect";
import type { Scope } from "effect";

import { analyseFrame } from "#/sync-lips/analyse.ts";
import { MicrophoneError } from "#/sync-lips/microphone-error.ts";
import { VowelTracker } from "#/sync-lips/tracker.ts";
import type { LipState } from "#/sync-lips/tracker.ts";
import type { Formants, LipControls } from "#/sync-lips/vowels.ts";
import type { Vowel } from "#/vowels.ts";

/** @hime5 utsushimi.microphone.fft-size */
const FFT_SIZE = 2048;

/** @hime5 utsushimi.microphone.no-smoothing */
const NO_SMOOTHING = 0;

/** @hime5 utsushimi.microphone.microphone */
export interface Microphone {
  readonly read: (dt: number) => LipState;
  readonly calibrate: (vowel: Vowel, millis: number) => Effect.Effect<Option.Option<Formants>>;
}

/** @hime5 utsushimi.microphone.opened */
interface Opened {
  readonly stream: MediaStream;
  readonly context: AudioContext;
  readonly analyser: AnalyserNode;
}

/** @hime5 utsushimi.microphone.request-stream */
const requestStream = Effect.tryPromise({
  try: () =>
    navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: false },
    }),
  catch: (cause) => MicrophoneError.make({ reason: reasonOf(cause) }),
});

/** @hime5 utsushimi.microphone.open */
const open = Effect.gen(function* open() {
  const stream = yield* requestStream;
  const context = new AudioContext();
  const analyser = context.createAnalyser();
  analyser.fftSize = FFT_SIZE;
  analyser.smoothingTimeConstant = NO_SMOOTHING;
  context.createMediaStreamSource(stream).connect(analyser);
  const opened: Opened = { stream, context, analyser };
  return opened;
});

const close = ({ stream, context }: Opened): Effect.Effect<void> =>
  Effect.gen(function* release() {
    for (const track of stream.getTracks()) {
      track.stop();
    }
    yield* Effect.promise(() => context.close());
  });

const reader =
  (settings: LipControls) =>
  ({ context, analyser }: Opened): Microphone => {
    const samples = new Float32Array(analyser.fftSize);
    const tracker = new VowelTracker(settings);
    return {
      read: (dt): ReturnType<Microphone["read"]> => {
        analyser.getFloatTimeDomainData(samples);
        return tracker.read(
          analyseFrame({ samples, sampleRate: context.sampleRate, gate: settings.gate }),
          dt,
        );
      },
      calibrate: (vowel, millis) =>
        Effect.gen(function* calibrate() {
          tracker.gather();
          yield* Effect.sleep(Duration.millis(millis));
          const learned = tracker.learned();
          if (Option.isSome(learned)) {
            settings.learn(vowel, learned.value);
          }
          return learned;
        }),
    };
  };

export const openMicrophone = (
  settings: LipControls,
): Effect.Effect<Microphone, MicrophoneError, Scope.Scope> =>
  Effect.map(Effect.acquireRelease(open, close), reader(settings));
