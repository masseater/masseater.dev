import { Array as Arr, Option, pipe } from "effect";

import type { Chord, SongData } from "#/song/index.ts";

/** @hime5 nembrook.vitest-setup.shape */
const SHAPE = { bars: 32, bpm: 120, phrase: 4, notes: 8, rested: 2, noteSteps: 2 } as const;

/** @hime5 nembrook.vitest-setup.beats */
const BEATS = 4;

/** @hime5 nembrook.vitest-setup.steps */
const STEPS = 16;

/** @hime5 nembrook.vitest-setup.tones */
const TONES = 12;

/** @hime5 nembrook.vitest-setup.middle */
const MIDDLE = 60;

/** @hime5 nembrook.vitest-setup.fifth */
const FIFTH = 7;

/** @hime5 nembrook.vitest-setup.none */
const NONE = 0;

/** @hime5 nembrook.vitest-setup.one */
const ONE = 1;

/** @hime5 nembrook.vitest-setup.heat */
const HEAT = { hot: 0.9, cool: 0.2, from: 8, to: 16 } as const;

/** @hime5 nembrook.vitest-setup.progression */
const PROGRESSION = [
  { degree: 0, third: 4, suffix: "" },
  { degree: 7, third: 4, suffix: "" },
  { degree: 9, third: 3, suffix: "m" },
  { degree: 5, third: 4, suffix: "" },
] as const;

/** @hime5 nembrook.vitest-setup.tune */
interface Tune {
  readonly key: string;
  readonly root: number;
}

/** @hime5 nembrook.vitest-setup.harmony */
interface Harmony {
  readonly chord: Chord;
  readonly arpeggio: readonly number[];
}

const harmonyOf = ({ root }: Tune, bar: number): Harmony => {
  const step = PROGRESSION[bar % PROGRESSION.length] ?? PROGRESSION[NONE];
  const base = (root + step.degree) % TONES;
  const arpeggio = [NONE, step.third, FIFTH];
  return {
    arpeggio,
    chord: {
      name: `${String(base)}${step.suffix}`,
      root: base,
      bass: base,
      tones: pipe(
        arpeggio,
        Arr.map((tone) => (base + tone) % TONES),
      ),
    },
  };
};

const sungNotes = (bar: number): number => {
  if (bar % SHAPE.phrase === SHAPE.phrase - ONE) {
    return SHAPE.notes - SHAPE.rested;
  }
  return SHAPE.notes;
};

const notesOf = (tune: Tune, bar: number): SongData["notes"] => {
  const { chord, arpeggio } = harmonyOf(tune, bar);
  return Arr.makeBy(sungNotes(bar), (note) => ({
    start: bar * STEPS + note * SHAPE.noteSteps,
    len: SHAPE.noteSteps,
    pitch: MIDDLE + chord.root + (arpeggio[note % arpeggio.length] ?? NONE),
  }));
};

const heatAt = (bar: number): number => {
  if (bar >= HEAT.from && bar < HEAT.to) {
    return HEAT.hot;
  }
  return HEAT.cool;
};

const tuneOf = (options: Tune): SongData => {
  const bars = Arr.makeBy(SHAPE.bars, (bar) => bar);
  return {
    key: options.key,
    id: options.key,
    title: options.key,
    bpm: SHAPE.bpm,
    offset: NONE,
    duration: (SHAPE.bars * BEATS * MIDDLE) / SHAPE.bpm,
    tonic: "C",
    mode: "major",
    beats: SHAPE.bars * BEATS,
    bars: pipe(
      bars,
      Arr.map((bar) => bar * BEATS),
    ),
    notes: pipe(
      bars,
      Arr.flatMap((bar) => notesOf(options, bar)),
    ),
    chords: Arr.makeBy(SHAPE.bars * BEATS, (beat) =>
      Option.some(harmonyOf(options, Math.floor(beat / BEATS)).chord),
    ),
    heat: pipe(bars, Arr.map(heatAt)),
    vocal: pipe(
      bars,
      Arr.map((bar) => sungNotes(bar) / SHAPE.notes),
    ),
    heatSource: Option.none(),
  };
};

declare global {
  var tune: typeof tuneOf;
}

globalThis.tune = tuneOf;
