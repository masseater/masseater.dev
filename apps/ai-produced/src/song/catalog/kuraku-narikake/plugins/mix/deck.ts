import type { Tape } from "@masseater.dev/daw-view";
import { tapeFor } from "@masseater.dev/fumx-studio/daw";
import type { Block } from "@masseater.dev/fumx-studio/live";
import { Array as Arr, Effect, Option, pipe } from "effect";
import type { Scope } from "effect";

import type { BlockSource } from "./master.ts";
import { MIX } from "./score.ts";

/** @hime5 ai-produced.deck.summed-frames */
const SUMMED_FRAMES = 32_768;

/** @hime5 ai-produced.deck.stereo */
const STEREO = 2;

/** @hime5 ai-produced.deck.first */
const FIRST = 0;

/** @hime5 ai-produced.deck.next */
const NEXT = 1;

/** @hime5 ai-produced.deck.silence */
const SILENCE = 0;

/** @hime5 ai-produced.deck.unscaled */
const UNSCALED = 1;

/** @hime5 ai-produced.deck.slot */
const SLOT = { drums: 0, music: 1 } as const;

/** @hime5 ai-produced.deck.summed */
const SUMMED = [true, false] as const;

/** @hime5 ai-produced.kuraku-narikake.deck.deck */
export type Deck = BlockSource &
  Readonly<{
    write: (
      slot: number,
      left: Float32Array<ArrayBuffer>,
      right: Float32Array<ArrayBuffer>,
    ) => void;
  }>;

/** @hime5 ai-produced.kuraku-narikake.deck.held */
export type Held = Readonly<{
  deck: Deck;
  tape: Option.Option<Tape>;
  slotOf: (name: string, drum: boolean) => number;
  drums: readonly boolean[];
}>;

/** @hime5 ai-produced.kuraku-narikake.deck.sum */
type Sum = Readonly<{ left: Float32Array<ArrayBuffer>; right: Float32Array<ArrayBuffer> }>;

const added = (
  sum: Sum,
  left: Float32Array<ArrayBuffer>,
  right: Float32Array<ArrayBuffer>,
): void => {
  for (let index = FIRST; index < sum.left.length; index += NEXT) {
    sum.left[index] = (sum.left[index] ?? SILENCE) + (left[index] ?? SILENCE);
    sum.right[index] = (sum.right[index] ?? SILENCE) + (right[index] ?? SILENCE);
  }
};

const interleaved = (sum: Sum, block: number): Block => {
  const from = block * SUMMED_FRAMES;
  const to = Math.min(sum.left.length, from + SUMMED_FRAMES);
  const data = new Float32Array((to - from) * STEREO);
  for (let index = from; index < to; index += NEXT) {
    const at = (index - from) * STEREO;
    data[at] = sum.left[index] ?? SILENCE;
    data[at + NEXT] = sum.right[index] ?? SILENCE;
  }
  return { channels: STEREO, scale: UNSCALED, data };
};

const summedDeck = (frames: number): Deck => {
  const sums: readonly Sum[] = pipe(
    SUMMED,
    Arr.map(() => ({ left: new Float32Array(frames), right: new Float32Array(frames) })),
  );
  return {
    frames: SUMMED_FRAMES,
    write: (slot, left, right): void => {
      const sum = Arr.get(sums, slot);
      if (Option.isSome(sum)) {
        added(sum.value, left, right);
      }
    },
    block: (index) =>
      Promise.resolve(
        pipe(
          sums,
          Arr.map((sum) => interleaved(sum, index)),
        ),
      ),
  };
};

const taped = (tape: Tape): Held => ({
  deck: { frames: tape.frames, write: tape.write, block: tape.block },
  tape: Option.some(tape),
  slotOf: (name) => MIX.order.indexOf(name),
  drums: pipe(
    MIX.order,
    Arr.map((name) =>
      pipe(
        MIX.tracks,
        Arr.some((track) => track.name === name && track.drum === true),
      ),
    ),
  ),
});

const summed = (frames: number): Held => ({
  deck: summedDeck(frames),
  tape: Option.none(),
  slotOf: (_name, drum): number => {
    if (drum) {
      return SLOT.drums;
    }
    return SLOT.music;
  },
  drums: SUMMED,
});

export const heldOn =
  (frames: number) =>
  (tape: Option.Option<Tape>): Held =>
    Option.match(tape, { onNone: () => summed(frames), onSome: taped });

export const deckFor = (frames: number): Effect.Effect<Held, never, Scope.Scope> =>
  Effect.map(tapeFor({ tracks: MIX.order.length, frames }), heldOn(frames));
