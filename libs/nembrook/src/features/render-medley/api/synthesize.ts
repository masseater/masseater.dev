import { Effect, Option, Schema } from "effect";
import {
  BasicMIDI,
  SoundBankLoader,
  SpessaSynthProcessor,
  SpessaSynthSequencer,
  audioToWav,
} from "spessasynth_core";
import type { BasicSoundBank } from "spessasynth_core";

import { buildMidi, midiBytes } from "#/features/render-medley/api/build-midi.ts";
import { MASTER_LIMITER, limit } from "#/features/render-medley/lib/limiter.ts";
import type { Plan } from "#/features/render-medley/model/plan.ts";

const SAMPLE_RATE = 44_100;
const TAIL_SECONDS = 3;
const BLOCK = 128;
const NONE = 0;
const MASTER = "Main_Output";

const taggedError = Schema.TaggedError;

export class RenderFailed extends taggedError<RenderFailed, { readonly brand: unique symbol }>()(
  "RenderFailed",
  { reason: Schema.String },
  { identifier: "RenderFailed" },
) {}

type Stereo = readonly [Float32Array, Float32Array];

export interface Rendered {
  readonly name: string;
  readonly midi: Uint8Array;
  readonly wav: Uint8Array;
}

const failure = (cause: unknown): RenderFailed => RenderFailed.make({ reason: String(cause) });

const arrayBufferOf = (bytes: Uint8Array): ArrayBuffer => new Uint8Array(bytes).buffer;

const startSynth = (bank: BasicSoundBank): Effect.Effect<SpessaSynthProcessor, RenderFailed> =>
  Effect.gen(function* startSynthesizer() {
    const synth = new SpessaSynthProcessor(SAMPLE_RATE, { eventsEnabled: false });
    synth.soundBankManager.addSoundBank(bank, "main");
    yield* Effect.tryPromise({ try: () => synth.ready, catch: failure });
    synth.setSystemParameter("autoAllocateVoices", true);
    return synth;
  });

const startSequencer = (synth: SpessaSynthProcessor, midi: BasicMIDI): SpessaSynthSequencer => {
  const sequencer = new SpessaSynthSequencer(synth);
  sequencer.loadNewSongList([midi]);
  sequencer.loopCount = NONE;
  sequencer.skipToFirstNoteOn = false;
  sequencer.play();
  return sequencer;
};

const fill = (
  synth: SpessaSynthProcessor,
  sequencer: SpessaSynthSequencer,
  count: number,
): Stereo => {
  const left = new Float32Array(count);
  const right = new Float32Array(count);
  for (let done = NONE; done < count; done += BLOCK) {
    sequencer.processTick();
    synth.process(left, right, done, Math.min(BLOCK, count - done));
  }
  return [left, right];
};

const play = (bank: BasicSoundBank, midi: BasicMIDI): Effect.Effect<Stereo, RenderFailed> =>
  Effect.gen(function* playMidi() {
    const synth = yield* startSynth(bank);
    const sequencer = startSequencer(synth, midi);
    const count = Math.ceil(SAMPLE_RATE * (midi.duration + TAIL_SECONDS));
    return yield* Effect.try({ try: () => fill(synth, sequencer, count), catch: failure });
  });

export const loadBank = (soundFont: Uint8Array): Effect.Effect<BasicSoundBank, RenderFailed> =>
  Effect.try({
    try: () => SoundBankLoader.fromArrayBuffer(arrayBufferOf(soundFont)),
    catch: failure,
  });

export const renderMedley = (
  plan: Plan,
  bank: BasicSoundBank,
  only: Option.Option<string>,
): Effect.Effect<Rendered, RenderFailed> =>
  Effect.gen(function* renderOne() {
    const bytes = midiBytes(buildMidi(plan, only));
    const midi = BasicMIDI.fromArrayBuffer(arrayBufferOf(bytes));
    const played = yield* play(bank, midi);
    const limited = limit(played, MASTER_LIMITER);
    const wav = audioToWav([...limited], SAMPLE_RATE, { normalizeAudio: false });
    return {
      name: Option.getOrElse(only, () => MASTER),
      midi: bytes,
      wav: new Uint8Array(wav),
    };
  }).pipe(Effect.withSpan("medley.render"));
