import { Array as Arr, Option, pipe } from "effect";
import { BasicMIDI, MIDIMessageTypes } from "spessasynth_core";
import { describe, expect, it } from "vite-plus/test";

import { arrange } from "#/render-medley/arrange.ts";
import { SYNC, VOICES } from "#/render-medley/voices.ts";
import type { SongData } from "#/song/index.ts";

import { buildMidi, midiBytes } from "./build-midi.ts";
import type { Design } from "./design.ts";
import { BARS, ROOTS, SONG_KEYS } from "./medley.test.fixture.ts";

/** @hime5 nembrook.build-midi.test.none */
const NONE = 0;

const design = (): Design => ({
  bpm: 170,
  bars: BARS,
  blocks: [
    { layer: 0, song: "first", srcBar: 0, bars: 4, at: 0, shift: 0 },
    { layer: 0, song: "second", srcBar: 8, bars: 4, at: 4, shift: -2 },
    { layer: 1, song: "third", srcBar: 16, bars: 4, at: 2, shift: 3 },
  ],
});

const songs = (): ReadonlyMap<string, SongData> =>
  new Map(
    pipe(
      SONG_KEYS,
      Arr.map((key) => [key, tune({ key, root: ROOTS[key] })] as const),
    ),
  );

/** @hime5 nembrook.build-midi.test.ticks-per-step */
const TICKS_PER_STEP = 120;

/** @hime5 nembrook.build-midi.test.last */
const LAST = -1;

/** @hime5 nembrook.build-midi.test.lead */
const LEAD = pipe(
  VOICES,
  Arr.findFirst((voice) => voice.track === "Lead"),
  Option.map((voice) => voice.channel),
  Option.getOrElse(() => NONE),
);

const parse = (bytes: Uint8Array): BasicMIDI =>
  BasicMIDI.fromArrayBuffer(new Uint8Array(bytes).buffer);

/** @hime5 nembrook.build-midi.test.everything */
const everything = Option.none<string>();

describe("the midi file written from a plan", () => {
  const { plan } = arrange(design(), songs());
  const bytesFor = (only: Option.Option<string>): Uint8Array =>
    pipe(buildMidi(plan, only), midiBytes);
  const wholeBytes = bytesFor(everything);
  const padBytes = bytesFor(Option.some("Pad"));
  const opensOf = (name: string, channel: number): readonly number[] =>
    pipe(
      parse(wholeBytes).tracks,
      Arr.filter((track) => track.name === name),
      Arr.flatMap((track) => [...track.events]),
      Arr.filter((event) => event.statusByte === MIDIMessageTypes.noteOn + channel),
      Arr.map((event) => event.ticks),
    );

  it("starts a sync note at tick 0 so the sequencer does not skip ahead", () => {
    expect(opensOf("sync", SYNC.channel)).toStrictEqual([NONE]);
  });

  it("puts the last lead note where the plan says, not clamped to an earlier tick", () => {
    const last = pipe(plan.notes.Lead, Arr.last);
    const expected = pipe(
      last,
      Option.map((note) => Math.round(note.start * TICKS_PER_STEP)),
    );
    const written = opensOf("Lead", LEAD);

    expect(Option.fromNullishOr(written.at(LAST))).toStrictEqual(expected);
  });

  it("writes the same bytes for the same plan", () => {
    expect(bytesFor(everything)).toStrictEqual(bytesFor(everything));
  });

  it("writes only one voice into a stem", () => {
    const stem = parse(padBytes);
    const names = pipe(
      stem.tracks,
      Arr.map((track) => track.name),
    );

    expect(names).toStrictEqual(["medley", "Pad", "sync"]);
  });
});
