import { Array as Arr, Schema, pipe } from "effect";

import { DesignBlockSchema } from "./design.ts";
import { DRUM_PARTS, TRACKS } from "./score.ts";
import { songOf } from "./sections.ts";
import type { Section, Songs } from "./sections.ts";

/** @hime5 nembrook.render-medley.plan.planned-note-schema */
const PlannedNoteSchema = Schema.Struct({
  pitch: Schema.Finite,
  start: Schema.Finite,
  len: Schema.Finite,
  vel: Schema.Int,
});

/** @hime5 nembrook.render-medley.plan.drum-hit-schema */
const DrumHitSchema = Schema.Struct({
  track: Schema.Literals(DRUM_PARTS),
  bar: Schema.Int,
  step: Schema.Int,
  vel: Schema.Int,
});

/** @hime5 nembrook.render-medley.plan.section-info-schema */
const SectionInfoSchema = Schema.Struct({
  name: Schema.String,
  key: Schema.String,
  start: Schema.Int,
  bars: Schema.Int,
  srcBar: Schema.Int,
  transpose: Schema.Int,
  octave: Schema.Int,
  bpm: Schema.Finite,
  g0: Schema.Finite,
});

/** @hime5 nembrook.render-medley.plan.repaired-schema */
const RepairedSchema = Schema.Struct({
  moved: Schema.Int,
  dropped: Schema.Int,
  total: Schema.Int,
});

/** @hime5 nembrook.render-medley.plan.plan-schema */
export const PlanSchema = Schema.Struct({
  bpm: Schema.Finite,
  bars: Schema.Int,
  endBar: Schema.Int,
  songs: Schema.Array(SectionInfoSchema),
  layers: Schema.Array(DesignBlockSchema),
  hits: Schema.Array(DrumHitSchema),
  notes: Schema.Record(Schema.Literals(TRACKS), Schema.Array(PlannedNoteSchema)),
  gate: Schema.Struct({
    clashes: Schema.Int,
    repaired: Schema.Record(Schema.String, RepairedSchema),
  }),
});

export type Plan = typeof PlanSchema.Type;

export const sectionInfos = (sections: readonly Section[], songs: Songs): Plan["songs"] =>
  pipe(
    sections,
    Arr.map((section) => ({
      name: section.song,
      key: section.song,
      start: section.at,
      bars: section.bars,
      srcBar: section.srcBar,
      transpose: section.shift,
      octave: section.oct,
      bpm: songOf(songs, section.song).bpm,
      g0: songOf(songs, section.song).offset,
    })),
  );
