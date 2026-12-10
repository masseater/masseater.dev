import { renderSegments } from "@r_masseater/node-repo/mapped-import";
import type { Segment } from "@r_masseater/node-repo/mapped-import";
import { Array as Arr, Match, pipe, String as Str } from "effect";

import type { SongOutline } from "./outline.ts";
import { parseRpp } from "./parse.ts";
import { outlineSong } from "./song.ts";

/**
 * @hime5 rpp-kit.song.test.support.small-rpp
 * @internal
 */
export const SMALL_RPP = `
<REAPER_PROJECT 0.1 7.0 0
  TEMPO 120 3 4
  SAMPLERATE 44100 0 0
  MARKER 1 0.000000 Intro 0 0 1 B {00000000-0000-0000-0000-000000000001}
  MARKER 2 4.000000 "Big Chorus" 0 0 1 B {00000000-0000-0000-0000-000000000002}
  <TRACK {00000000-0000-0000-0000-000000000010}
    NAME Keys
    <ITEM
      POSITION 1
      LENGTH 2
      NAME Keys
      <SOURCE MIDI
        HASDATA 1 960 QN
        E 0 90 3c 64
        E 960 80 3c 00
        E 0 90 40 50
        E 480 80 40 00
      >
    >
  >
  <TRACK {00000000-0000-0000-0000-000000000011}
    NAME Vocal
    <ITEM
      POSITION 2
      LENGTH 6
      <SOURCE WAVE
        FILE "vocal take.wav"
      >
    >
  >
>
`;

/** @internal */
export const outlineOf = (source: string): SongOutline => {
  const parsed = parseRpp(source);
  if (parsed.status === "error") {
    throw new Error(parsed.error.message);
  }
  return outlineSong(parsed.root);
};

/** @internal */
export const outline = (): SongOutline => outlineOf(SMALL_RPP);

const sourceOf = ({ start, end }: Readonly<{ start: number; end: number }>): string =>
  pipe(SMALL_RPP, Str.slice(start, end));

/** @internal */
export const render = (segments: readonly Segment[]): string =>
  renderSegments({ content: SMALL_RPP, segments });

/** @internal */
export const atomsOf = (segments: readonly Segment[]): readonly string[] =>
  pipe(
    segments,
    Arr.flatMap((segment) =>
      Match.value(segment).pipe(
        Match.when({ kind: "atom" }, (atom) => [sourceOf(atom)]),
        Match.orElse(() => []),
      ),
    ),
  );
