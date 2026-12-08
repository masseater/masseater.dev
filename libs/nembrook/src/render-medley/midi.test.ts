import { Array as Arr, Option, Order, pipe } from "effect";
import { describe, expect, it } from "vite-plus/test";

import { design, songs } from "./arrange.test.support.ts";
import { arrange } from "./arrange.ts";
import { DRUMS, midiTracks } from "./midi.ts";
import type { MidiTrack } from "./midi.ts";
import { VOICES } from "./voices.ts";

/** @hime5 nembrook.midi.test.one */
const ONE = 1;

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
