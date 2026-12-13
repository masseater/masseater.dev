import { Array as Arr, Duration, Effect, Option, Schema } from "effect";
import {
  AudioFiles,
  BasicMIDI,
  SoundBankLoader,
  SpessaSynthProcessor,
  SpessaSynthSequencer,
} from "spessasynth_core";
import type { BasicSoundBank } from "spessasynth_core";

import { buildMidi, midiBytes } from "#/render-medley/build-midi.ts";
import { MASTER_LIMITER, limit } from "#/render-medley/limiter.ts";
import type { Channel, Stereo } from "#/render-medley/limiter.ts";
import type { Plan } from "#/render-medley/plan.ts";
import { BLOCK, SAMPLE_RATE, TAIL_SECONDS } from "#/render-medley/units.ts";

/** @hime5 nembrook.synthesize.slice-blocks */
const SLICE_BLOCKS = 344;

/** @hime5 nembrook.synthesize.pause-millis */
const PAUSE_MILLIS = 1;

/** @hime5 nembrook.synthesize.one */
const ONE = 1;

/** @hime5 nembrook.synthesize.none */
const NONE = 0;

/** @hime5 nembrook.synthesize.master */
const MASTER = "Main_Output";

const taggedError = Schema.TaggedError;

export class RenderFailed extends taggedError<RenderFailed, { readonly brand: unique symbol }>()(
  "RenderFailed",
  { reason: Schema.String },
  { identifier: "RenderFailed" },
) {}

/** @hime5 nembrook.render-medley.synthesize.rendered */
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

/** @hime5 nembrook.render-medley.synthesize.target */
interface Target {
  readonly synth: SpessaSynthProcessor;
  readonly sequencer: SpessaSynthSequencer;
  readonly left: Channel;
  readonly right: Channel;
}

const writeSlice = (target: Target, from: number): void => {
  const { synth, sequencer, left, right } = target;
  const end = Math.min(left.length, from + SLICE_BLOCKS * BLOCK);
  for (let done = from; done < end; done += BLOCK) {
    sequencer.processTick();
    synth.process(left, right, done, Math.min(BLOCK, end - done));
  }
};

const sliced = (target: Target, slice: number): Effect.Effect<void, RenderFailed> =>
  Effect.try({
    try: () => {
      writeSlice(target, slice * SLICE_BLOCKS * BLOCK);
    },
    catch: failure,
  });

/** @hime5 nembrook.synthesize.pause */
const pause = Effect.sleep(Duration.millis(PAUSE_MILLIS));

const fill = (
  synth: SpessaSynthProcessor,
  sequencer: SpessaSynthSequencer,
  count: number,
): Effect.Effect<Stereo, RenderFailed> =>
  Effect.gen(function* fillSlices() {
    const target = {
      synth,
      sequencer,
      left: new Float32Array(count),
      right: new Float32Array(count),
    };
    const slices = Math.ceil(count / (SLICE_BLOCKS * BLOCK));
    yield* Effect.forEach(
      Arr.range(NONE, slices - ONE),
      (slice) => sliced(target, slice).pipe(Effect.andThen(pause)),
      { concurrency: ONE, discard: true },
    );
    return [target.left, target.right] as const;
  });

const play = (
  bank: BasicSoundBank,
  midi: BasicMIDI,
  count: number,
): Effect.Effect<Stereo, RenderFailed> =>
  Effect.gen(function* playMidi() {
    const synth = yield* startSynth(bank);
    const sequencer = startSequencer(synth, midi);
    return yield* fill(synth, sequencer, count);
  });

export const renderWindow = (
  bank: BasicSoundBank,
  bytes: Uint8Array,
  count: number,
): Effect.Effect<Stereo, RenderFailed> =>
  Effect.suspend(() => play(bank, BasicMIDI.fromArrayBuffer(arrayBufferOf(bytes)), count));

export const loadBank = (soundFont: Uint8Array): Effect.Effect<BasicSoundBank, RenderFailed> =>
  Effect.try({
    try: () => SoundBankLoader.fromArrayBuffer(arrayBufferOf(soundFont)),
    catch: failure,
  });

/** @hime5 nembrook.render-medley.synthesize.mixed */
export interface Mixed {
  readonly name: string;
  readonly midi: Uint8Array;
  readonly stereo: Stereo;
}

export const mixMedley = (
  plan: Plan,
  bank: BasicSoundBank,
  only: Option.Option<string>,
): Effect.Effect<Mixed, RenderFailed> =>
  Effect.gen(function* mixOne() {
    const bytes = midiBytes(buildMidi(plan, only));
    const midi = BasicMIDI.fromArrayBuffer(arrayBufferOf(bytes));
    const played = yield* play(bank, midi, Math.ceil(SAMPLE_RATE * (midi.duration + TAIL_SECONDS)));
    return {
      name: Option.getOrElse(only, () => MASTER),
      midi: bytes,
      stereo: limit(played, MASTER_LIMITER),
    };
  }).pipe(Effect.withSpan("medley.render"));

export const renderMedley = (
  plan: Plan,
  bank: BasicSoundBank,
  only: Option.Option<string>,
): Effect.Effect<Rendered, RenderFailed> =>
  mixMedley(plan, bank, only).pipe(
    Effect.map(({ name, midi, stereo }) => ({
      name,
      midi,
      wav: new Uint8Array(AudioFiles.writeWAV([...stereo], SAMPLE_RATE, { normalizeAudio: false })),
    })),
  );
