import { Array as Arr, Option, Order, Schema, pipe } from "effect";

/** @hime5 nembrook.song.pitch-classes */
export const PITCH_CLASSES = 12;

/** @hime5 nembrook.song.steps-per-beat */
export const STEPS_PER_BEAT = 4;

/** @hime5 nembrook.song.beats-per-bar */
export const BEATS_PER_BAR = 4;

/** @hime5 nembrook.song.steps-per-bar */
export const STEPS_PER_BAR = 16;

/** @hime5 nembrook.song.rest */
export const REST = -1;

/** @hime5 nembrook.song.no-root */
export const NO_ROOT = -1;

/** @hime5 nembrook.song.seconds-per-minute */
const SECONDS_PER_MINUTE = 60;

/** @hime5 nembrook.song.triad */
export const TRIAD = 3;

/** @hime5 nembrook.song.minor-third */
const MINOR_THIRD = 3;

/** @hime5 nembrook.song.major-third */
const MAJOR_THIRD = 4;

/** @hime5 nembrook.song.no-third */
const NO_THIRD = 0;

/** @hime5 nembrook.song.neighbor */
const NEIGHBOR = 1;

/** @hime5 nembrook.song.member */
const MEMBER = 1;

/** @hime5 nembrook.song.first */
const FIRST = 0;

/** @hime5 nembrook.song.last */
const LAST = 1;

/** @hime5 nembrook.song.song.note-schema */
export const NoteSchema = Schema.Struct({
  start: Schema.Int,
  len: Schema.Int,
  pitch: Schema.Int,
});

/** @hime5 nembrook.song.song.chord-schema */
export const ChordSchema = Schema.Struct({
  name: Schema.String,
  root: Schema.Int,
  bass: Schema.Int,
  tones: Schema.Array(Schema.Int),
});

/** @hime5 nembrook.song.song.song-data-schema */
export const SongDataSchema = Schema.Struct({
  key: Schema.String,
  id: Schema.String,
  title: Schema.String,
  bpm: Schema.Finite,
  offset: Schema.Finite,
  duration: Schema.Finite,
  tonic: Schema.String,
  mode: Schema.String,
  beats: Schema.Int,
  bars: Schema.Array(Schema.Int),
  notes: Schema.Array(NoteSchema),
  chords: ChordSchema.pipe(Schema.OptionFromNullOr, Schema.Array),
  heat: Schema.Array(Schema.Finite),
  vocal: Schema.Array(Schema.Finite),
  heatSource: Schema.String.pipe(Schema.OptionFromNullOr),
});

export type Chord = typeof ChordSchema.Type;

export type SongData = typeof SongDataSchema.Type;

/** @hime5 nembrook.song.song */
export interface Song extends SongData {
  readonly melody: Int16Array;
  readonly roots: Int8Array;
  readonly thirds: Int8Array;
  readonly triads: Int8Array;
  readonly tones: Uint8Array;
  readonly clashes: Uint8Array;
  readonly rank: readonly number[];
}

export const pitchClass = (pitch: number): number =>
  pitch - PITCH_CLASSES * Math.floor(pitch / PITCH_CLASSES);

const melodyOf = (song: SongData): Int16Array => {
  const steps = song.beats * STEPS_PER_BEAT;
  const melody = new Int16Array(steps).fill(REST);
  for (const note of song.notes) {
    melody.fill(note.pitch, note.start, Math.min(steps, note.start + note.len));
  }
  return melody;
};

const thirdOf = (chord: Chord): number => {
  if (chord.tones.includes(pitchClass(chord.root + MINOR_THIRD))) {
    return MINOR_THIRD;
  }
  if (chord.tones.includes(pitchClass(chord.root + MAJOR_THIRD))) {
    return MAJOR_THIRD;
  }
  return NO_THIRD;
};

const clashesWith = (triad: readonly number[], tone: number): boolean =>
  !triad.includes(tone) &&
  (triad.includes(pitchClass(tone - NEIGHBOR)) || triad.includes(pitchClass(tone + NEIGHBOR)));

/** @hime5 nembrook.song.song.chord-tables */
interface ChordTables {
  readonly roots: Int8Array;
  readonly thirds: Int8Array;
  readonly triads: Int8Array;
  readonly tones: Uint8Array;
  readonly clashes: Uint8Array;
}

const writeChord = (tables: ChordTables, beat: number, chord: Chord): void => {
  const triad = chord.tones.slice(FIRST, TRIAD);
  tables.roots[beat] = chord.root;
  tables.thirds[beat] = thirdOf(chord);
  tables.triads.set(triad, beat * TRIAD);
  for (const tone of Arr.range(FIRST, PITCH_CLASSES - LAST)) {
    tables.tones[beat * PITCH_CLASSES + tone] = Number(triad.includes(tone)) * MEMBER;
    tables.clashes[beat * PITCH_CLASSES + tone] = Number(clashesWith(triad, tone)) * MEMBER;
  }
};

const chordTablesOf = (song: SongData): ChordTables => {
  const tables = {
    roots: new Int8Array(song.beats).fill(NO_ROOT),
    thirds: new Int8Array(song.beats),
    triads: new Int8Array(song.beats * TRIAD).fill(NO_ROOT),
    tones: new Uint8Array(song.beats * PITCH_CLASSES),
    clashes: new Uint8Array(song.beats * PITCH_CLASSES),
  };
  for (const [beat, chord] of song.chords.entries()) {
    if (Option.isSome(chord) && beat < song.beats) {
      writeChord(tables, beat, chord.value);
    }
  }
  return tables;
};

const rankOf = (heat: readonly number[]): readonly number[] => {
  const sorted = Arr.sort(heat, Order.Number);
  const top = Math.max(LAST, heat.length - LAST);
  const below = (value: number): number =>
    pipe(
      sorted,
      Arr.findFirstIndex((other) => other >= value),
      Option.getOrElse(() => FIRST),
    );
  return pipe(
    heat,
    Arr.map((value) => below(value) / top),
  );
};

export const prepare = (song: SongData): Song => ({
  ...song,
  ...chordTablesOf(song),
  melody: melodyOf(song),
  rank: rankOf(song.heat),
});

/** @hime5 nembrook.song.song.spot */
export interface Spot {
  readonly song: Song;
  readonly bar: number;
}

export const barBeat = ({ song, bar }: Spot): number => song.bars[bar] ?? FIRST;

export const barSeconds = (spot: Spot): number =>
  spot.song.offset + (barBeat(spot) * SECONDS_PER_MINUTE) / spot.song.bpm;

export const barNear = ({ song, seconds }: Readonly<{ song: Song; seconds: number }>): number => {
  const distance = (bar: number): number => Math.abs(barSeconds({ song, bar }) - seconds);
  let best = FIRST;
  for (const bar of song.bars.keys()) {
    if (distance(bar) < distance(best)) {
      best = bar;
    }
  }
  return best;
};
