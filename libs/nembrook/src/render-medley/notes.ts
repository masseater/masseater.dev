import { Array as Arr, pipe } from "effect";

import { STEPS_PER_BAR } from "#/song/index.ts";

import { accompanimentOf } from "./accompany.ts";
import { counterOf } from "./counter.ts";
import { guestsOf, hotBars } from "./design.ts";
import type { Design, DesignBlock } from "./design.ts";
import { harmonyOf } from "./harmony.ts";
import { leadOf, melodyOf } from "./lead.ts";
import { scoreOf, voiced } from "./score.ts";
import type { Score } from "./score.ts";
import { sectionsFor } from "./sections.ts";
import type { Section, Songs } from "./sections.ts";
import type { Harmony } from "./segments.ts";

/** @hime5 nembrook.render-medley.notes.written */
export interface Written {
  readonly sections: readonly Section[];
  readonly guests: readonly DesignBlock[];
  readonly harmony: Harmony;
  readonly score: Score;
}

export const writeNotes = (design: Design, songs: Songs): Written => {
  const sections = sectionsFor(design, songs);
  const end = design.bars * STEPS_PER_BAR;
  const melody = melodyOf(sections, songs);
  const harmony = harmonyOf({ sections, songs, melody, end });
  const guests = guestsOf(design);
  const hot = hotBars(design);
  const backing = { harmony, sections, hot, bars: design.bars, end };
  const notes = [
    ...leadOf(melody),
    ...counterOf({ guests, songs, melody, harmony }),
    ...accompanimentOf(backing),
  ];
  return { sections, guests, harmony, score: scoreOf(pipe(notes, Arr.map(voiced))) };
};
