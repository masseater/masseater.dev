import { Array as Arr, Boolean as Bool, Option, Order, pipe, Number as Num } from "effect";

import type { Edge, Placed } from "#/candidate/index.ts";
import { barSeconds } from "#/song/index.ts";
import type { Song } from "#/song/index.ts";

import { Clip } from "./playback.ts";
import type { AnyClip } from "./playback.ts";

/** @hime5 nembrook.clips.none */
const NONE = 0;

/** @hime5 nembrook.clips.last */
const LAST = 1;

/** @hime5 nembrook.clips.seconds-per-bar-at-one-bpm */
const SECONDS_PER_BAR_AT_ONE_BPM = 240;

/** @hime5 nembrook.clips.base-layer */
const BASE_LAYER = 0;

/** @hime5 nembrook.clips.gain */
const GAIN = { base: 0.8, layer: 1, chords: 0.75, voice: 1, audition: 0.9 } as const;

/** @hime5 nembrook.clips.bars */
const BARS = { stack: 8, join: 4 } as const;

/** @hime5 nembrook.clips.stem */
const STEM = { mix: "", vocals: "-v" } as const;

type Stem = keyof typeof STEM;

/** @hime5 nembrook.preview-audio.clips.find-song */
export type FindSong = (key: string) => Option.Option<Song>;

/** @hime5 nembrook.preview-audio.clips.piece */
interface Piece {
  readonly song: Song;
  readonly stem: Stem;
  readonly bar: number;
  readonly bars: number;
  readonly shift: number;
  readonly at: number;
  readonly gain: number;
  readonly bpm: number;
}

/** @hime5 nembrook.preview-audio.clips.clip-span */
export interface ClipSpan {
  readonly layer: number;
  readonly song: string;
  readonly srcBar: number;
  readonly bars: number;
  readonly at: number;
  readonly shift: number;
}

const secondsOf = (bars: number, bpm: number): number => (bars * SECONDS_PER_BAR_AT_ONE_BPM) / bpm;

const cut = ({ song, stem, bar, bars, shift, at, gain, bpm }: Piece): AnyClip => {
  const inside = Num.clamp(bar, { minimum: NONE, maximum: song.bars.length - LAST });
  return Clip.Cut({
    url: `audio/${song.key}${STEM[stem]}.mp3`,
    sec: barSeconds({ song, bar: inside }),
    seconds: secondsOf(bars, song.bpm),
    tempo: bpm / song.bpm,
    shift,
    at: secondsOf(at, bpm),
    gain,
  });
};

const byStart = Order.mapInput(Order.Number, (clip: AnyClip) =>
  Clip.match(clip, { Cut: (found) => found.at, File: () => NONE, Rendered: () => NONE }),
);

const stemOf = (layer: number): Pick<Piece, "gain" | "stem"> => {
  if (layer === BASE_LAYER) {
    return { stem: "mix", gain: GAIN.base };
  }
  return { stem: "vocals", gain: GAIN.layer };
};

/** @stability experimental */
export const timelineClips = ({
  find,
  blocks,
  bpm,
  from,
  to,
}: Readonly<{
  find: FindSong;
  blocks: readonly ClipSpan[];
  bpm: number;
  from: number;
  to: number;
}>): readonly AnyClip[] =>
  pipe(
    blocks,
    Arr.map((block) => {
      const start = Math.max(block.at, from);
      const bars = Math.min(block.at + block.bars, to) - start;
      return pipe(
        find(block.song),
        Option.filter(() => bars > NONE),
        Option.map((song) =>
          cut({
            ...stemOf(block.layer),
            song,
            bar: block.srcBar + start - block.at,
            bars,
            shift: block.shift,
            at: start - from,
            bpm,
          }),
        ),
      );
    }),
    Arr.getSomes,
    Arr.sortBy(byStart),
  );

/** @stability experimental */
export const stackClips = ({
  find,
  bpm,
  songs,
  bars,
  chords,
}: Readonly<{
  find: FindSong;
  bpm: number;
  songs: readonly Placed[];
  bars: number;
  chords: string;
}>): readonly AnyClip[] =>
  pipe(
    songs,
    Arr.map((placed) =>
      pipe(
        find(placed.key),
        Option.map((song) => {
          const part = Bool.match(placed.key === chords, {
            onFalse: () => ({ stem: "vocals", gain: GAIN.voice }) as const,
            onTrue: () => ({ stem: "mix", gain: GAIN.chords }) as const,
          });
          return cut({
            ...part,
            song,
            bar: placed.bar,
            bars: Math.min(bars, BARS.stack),
            shift: placed.shift,
            at: NONE,
            bpm,
          });
        }),
      ),
    ),
    Arr.getSomes,
  );

/** @stability experimental */
export const joinClips = ({
  find,
  bpm,
  from,
  to,
  shift,
}: Readonly<{
  find: FindSong;
  bpm: number;
  from: Edge;
  to: Edge;
  shift: number;
}>): readonly AnyClip[] => {
  const mix = { stem: "mix", gain: GAIN.audition, bars: BARS.join, bpm } as const;
  const out = pipe(
    find(from.key),
    Option.map((song) => cut({ ...mix, song, bar: from.bar - BARS.join, shift: NONE, at: NONE })),
  );
  const into = pipe(
    find(to.key),
    Option.map((song) => cut({ ...mix, song, bar: to.bar, shift, at: BARS.join })),
  );
  return Arr.getSomes([out, into]);
};

/** @stability experimental */
export const auditionClips = ({
  song,
  bar,
  bars,
}: Readonly<{ song: Song; bar: number; bars: number }>): readonly AnyClip[] => [
  cut({
    song,
    stem: "mix",
    bar,
    bars,
    shift: NONE,
    at: NONE,
    gain: GAIN.audition,
    bpm: song.bpm,
  }),
];

/** @stability experimental */
export const fileClips = (url: string): readonly AnyClip[] => [Clip.File({ url })];

/** @stability experimental */
export const renderedClips = ({
  key,
  from,
}: Readonly<{ key: string; from: number }>): readonly AnyClip[] => [Clip.Rendered({ key, from })];
