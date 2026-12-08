import { Array as Arr } from "effect";
import { expect, test } from "vite-plus/test";

import { midiNotes } from "./midi.ts";
import type { MidiClip } from "./midi.ts";
import { parseRpp } from "./parse.ts";

/** @hime5 rpp-kit.midi.test.mixed-source */
const MIXED_SOURCE = `<SOURCE MIDI
  HASDATA 1 960 QN
  E 0 90 3c 64
  E 480 80 3c 00
  <X 480 0 0 0 3 "Bass"
    /wNCYXNz
  >
  Em 0 90 3e 64
  Em 480 80 3e 00
  e 0 90 40 64
  e 480 80 40 00
  <xm 480 0
    /wNCYXNz
  >
>
`;

/** @hime5 rpp-kit.midi.test.muted-off-source */
const MUTED_OFF_SOURCE = `<SOURCE MIDI
  HASDATA 1 960 QN
  E 0 90 3c 64
  Em 480 80 3c 00
  E 480 80 3c 00
>
`;

const clipOf = (source: string): MidiClip => {
  const parsed = parseRpp(source);
  if (parsed.status === "error") {
    throw new Error(parsed.error.message);
  }
  return midiNotes(parsed.root);
};

test("ミュートしたイベントと拡張イベントは鳴らさず、その分だけ時間を進める", () => {
  expect(clipOf(MIXED_SOURCE)).toStrictEqual({
    notes: [
      { pitch: 60, velocity: 100, start: 0, end: 0.5 },
      { pitch: 64, velocity: 100, start: 1.5, end: 2 },
    ],
    length: 2.5,
  });
});

test("ミュートしたノートオフは、鳴っているノートを閉じない", () => {
  expect(clipOf(MUTED_OFF_SOURCE)).toStrictEqual({
    notes: [{ pitch: 60, velocity: 100, start: 0, end: 1 }],
    length: 1,
  });
});

/** @hime5 rpp-kit.midi.test.long-clip-notes */
const LONG_CLIP_NOTES = 50_000;

/** @hime5 rpp-kit.midi.test.long-clip-timeout-ms */
const LONG_CLIP_TIMEOUT_MS = 20_000;

/** @hime5 rpp-kit.midi.test.long-clip-source */
const longClipSource = `<SOURCE MIDI
  HASDATA 1 960 QN
${Arr.join(
  Arr.makeBy(LONG_CLIP_NOTES, () => "  E 480 90 3c 64\n  E 480 80 3c 00"),
  "\n",
)}
>
`;

test(
  "何万ものノートがあるクリップも、ノートの数に比例する時間で読む",
  () => {
    expect(clipOf(longClipSource).notes).toHaveLength(LONG_CLIP_NOTES);
  },
  LONG_CLIP_TIMEOUT_MS,
);
