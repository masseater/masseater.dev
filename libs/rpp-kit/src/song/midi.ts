import {
  Array as Arr,
  Chunk as Seq,
  Match,
  Number as Num,
  Option,
  Order,
  Record as Rec,
  pipe,
} from "effect";

import { PARAM_INDEX, ZERO, numberOr, paramOf } from "./nodes.ts";
import type { Chunk, Line, Node, Param } from "./parse.ts";

/** @hime5 rpp-kit.midi.source-note */
export type SourceNote = Readonly<{ pitch: number; velocity: number; start: number; end: number }>;

/** @hime5 rpp-kit.midi.midi-clip */
export type MidiClip = Readonly<{ notes: readonly SourceNote[]; length: number }>;

/** @hime5 rpp-kit.midi.pending */
type Pending = Readonly<{ start: number; velocity: number }>;

/** @hime5 rpp-kit.midi.event */
type Event = Readonly<{ ticks: number; kind: number; pitch: number; velocity: number }>;

/** @hime5 rpp-kit.midi.timed */
type Timed = Readonly<{ event: Event; beat: number }>;

/** @hime5 rpp-kit.midi.midi-state */
type MidiState = Readonly<{
  open: Readonly<Record<string, Pending>>;
  notes: Seq.Chunk<SourceNote>;
}>;

/** @hime5 rpp-kit.midi.default-ticks-per-quarter */
const DEFAULT_TICKS_PER_QUARTER = 960;

/** @hime5 rpp-kit.midi.hex */
const HEX = 16;

/** @hime5 rpp-kit.midi.initial-total */
const INITIAL_TOTAL = 1;

/** @hime5 rpp-kit.midi.note-on */
const NOTE_ON = 0x90;

/** @hime5 rpp-kit.midi.note-off */
const NOTE_OFF = 0x80;

/** @hime5 rpp-kit.midi.silent */
const SILENT = 0;

/** @hime5 rpp-kit.midi.note-events */
const NOTE_EVENTS: ReadonlySet<string> = new Set(["E", "e"]);

/** @hime5 rpp-kit.midi.muted-events */
const MUTED_EVENTS: ReadonlySet<string> = new Set(["Em", "em"]);

/** @hime5 rpp-kit.midi.extended-events */
const EXTENDED_EVENTS: ReadonlySet<string> = new Set(["X", "x", "Xm", "xm"]);

const byStart = Order.mapInput(Order.Number, (note: SourceNote) => note.start);

const hexAt =
  (index: number) =>
  (params: readonly Param[]): number =>
    pipe(
      Arr.get(params, index),
      Option.map((param) => Number.parseInt(param.text, HEX)),
      Option.filter((value) => !Number.isNaN(value)),
      Option.getOrElse(() => ZERO),
    );

const ticksOf = (node: Node): number => numberOr(ZERO)(Arr.get(node.params, PARAM_INDEX.first));

const eventOf = (line: Line): Event => {
  const status = hexAt(PARAM_INDEX.second)(line.params);
  return {
    ticks: ticksOf(line),
    kind: status - (status % HEX),
    pitch: hexAt(PARAM_INDEX.third)(line.params),
    velocity: hexAt(PARAM_INDEX.fourth)(line.params),
  };
};

const silentOf = (node: Node): Event => ({
  ticks: ticksOf(node),
  kind: SILENT,
  pitch: ZERO,
  velocity: ZERO,
});

const eventsOf = (node: Node): readonly Event[] =>
  Match.value(node).pipe(
    Match.when({ kind: "line", token: (token) => NOTE_EVENTS.has(token) }, (line) => [
      eventOf(line),
    ]),
    Match.when({ kind: "line", token: (token) => MUTED_EVENTS.has(token) }, (line) => [
      silentOf(line),
    ]),
    Match.when({ kind: "chunk", token: (token) => EXTENDED_EVENTS.has(token) }, (chunk) => [
      silentOf(chunk),
    ]),
    Match.orElse(() => []),
  );

const release =
  ({ event, beat }: Timed) =>
  (state: MidiState): MidiState =>
    Option.match(Rec.get(state.open, String(event.pitch)), {
      onNone: () => state,
      onSome: (pending) => ({
        open: Rec.remove(state.open, String(event.pitch)),
        notes: Seq.append(state.notes, {
          pitch: event.pitch,
          velocity: pending.velocity,
          start: pending.start,
          end: beat,
        }),
      }),
    });

const apply =
  (timed: Timed) =>
  (state: MidiState): MidiState =>
    Match.value(timed.event).pipe(
      Match.when({ kind: NOTE_ON, velocity: Num.isGreaterThan(ZERO) }, (event) => ({
        ...state,
        open: Rec.set(state.open, String(event.pitch), {
          start: timed.beat,
          velocity: event.velocity,
        }),
      })),
      Match.when({ kind: (kind: number) => kind === NOTE_ON || kind === NOTE_OFF }, () =>
        release(timed)(state),
      ),
      Match.orElse(() => state),
    );

const timedEvents = (source: Chunk): readonly Timed[] => {
  const ticksPerQuarter = numberOr(DEFAULT_TICKS_PER_QUARTER)(
    paramOf({ chunk: source, token: "HASDATA", index: PARAM_INDEX.second }),
  );
  const events = pipe(source.children, Arr.flatMap(eventsOf));
  const ticks = Arr.scan(events, ZERO, (total, event) => total + event.ticks);
  return Arr.zipWith(events, Arr.drop(ticks, INITIAL_TOTAL), (event, total) => ({
    event,
    beat: total / ticksPerQuarter,
  }));
};

export const midiNotes = (source: Chunk): MidiClip => {
  const timed = timedEvents(source);
  let state: MidiState = { open: {}, notes: Seq.empty<SourceNote>() };
  for (const event of timed) {
    state = apply(event)(state);
  }
  return {
    notes: Arr.sortWith(Seq.toReadonlyArray(state.notes), (note) => note, byStart),
    length: Option.match(Arr.last(timed), { onNone: () => ZERO, onSome: ({ beat }) => beat }),
  };
};
