import { Array as Arr, Option, Order, pipe } from "effect";
import { describe, expect, it } from "vite-plus/test";

import type { SongData } from "#/song/index.ts";

import { arrange } from "./arrange.ts";
import type { Design } from "./design.ts";
import { BARS, ROOTS, SONG_KEYS } from "./medley.test.fixture.ts";
import { DRUMS, midiTracks } from "./midi.ts";
import type { MidiTrack } from "./midi.ts";
import { VOICES } from "./voices.ts";

/** @hime5 nembrook.midi.test.one */
const ONE = 1;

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

/** @hime5 nembrook.midi.test.two */
const TWO = 2;

const namesOf = (tracks: readonly MidiTrack[]): readonly string[] =>
  pipe(
    tracks,
    Arr.map((track) => track.name),
  );

const byTick = Order.mapInput(Order.Number, (event: MidiTrack["events"][number]) => event.tick);

describe("midi tracks of a plan", () => {
  const { plan } = arrange(design(), songs());
  const tracks = midiTracks(plan, Option.none());

  it("has one track per voice and one for the drums", () => {
    const voices = pipe(
      VOICES,
      Arr.map((voice) => voice.track),
    );

    expect(namesOf(tracks)).toStrictEqual([...voices, DRUMS]);
  });

  it("never lists an event before an earlier tick", () => {
    for (const track of tracks) {
      expect(Arr.sort(track.events, byTick)).toStrictEqual(track.events);
    }
  });

  it("never closes a note after opening another on the same tick", () => {
    for (const track of tracks) {
      const pairs = Arr.zip(track.events, Arr.drop(track.events, ONE));
      for (const [event, next] of pairs) {
        expect(event.tick === next.tick && event.on && !next.on).toBe(false);
      }
    }
  });

  it("opens and closes every note exactly once", () => {
    for (const track of tracks) {
      const opened = pipe(
        track.events,
        Arr.filter((event) => event.on),
      );

      expect(track.events).toHaveLength(opened.length * TWO);
    }
  });

  it("keeps only the track asked for", () => {
    const bass = midiTracks(plan, Option.some("Bass"));
    const drums = midiTracks(plan, Option.some(DRUMS));

    expect(namesOf(bass)).toStrictEqual(["Bass"]);
    expect(namesOf(drums)).toStrictEqual([DRUMS]);
  });
});
