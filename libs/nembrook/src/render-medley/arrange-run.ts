import { problemsOf } from "./checks.ts";
import { clashesOf } from "./clashes.ts";
import type { Design } from "./design.ts";
import { drumJitter, drumsOf } from "./drums.ts";
import { writeNotes } from "./notes.ts";
import { sectionInfos } from "./plan.ts";
import type { Plan } from "./plan.ts";
import { consonantScore } from "./repair.ts";
import type { Songs } from "./sections.ts";
import { ONE } from "./units.ts";

/** @hime5 nembrook.render-medley.arrange-run.arranged */
export interface Arranged {
  readonly plan: Plan;
  readonly problems: readonly string[];
}

export const arrangeRun = (design: Design, songs: Songs, offset: number): Arranged => {
  const written = writeNotes(design, songs);
  const consonant = consonantScore(written.score, written.harmony);
  const hits = drumsOf(written.sections, design.bars, drumJitter());
  const checked = {
    score: consonant.score,
    hits,
    harmony: written.harmony,
    bars: design.bars,
    offset,
  };
  return {
    problems: problemsOf(checked),
    plan: {
      bpm: design.bpm,
      bars: design.bars + ONE,
      endBar: design.bars,
      songs: sectionInfos(written.sections, songs),
      layers: written.guests,
      hits,
      notes: consonant.score,
      gate: { clashes: clashesOf(consonant.score).length, repaired: consonant.repaired },
    },
  };
};
