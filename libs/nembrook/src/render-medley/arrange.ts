import { Array as Arr, Number as Num, Option, Record, pipe } from "effect";

import { STEPS_PER_BAR } from "#/song/index.ts";

import { arrangeRun } from "./arrange-run.ts";
import type { Arranged } from "./arrange-run.ts";
import { guestsOf, sectionsOf } from "./design.ts";
import type { Design, DesignBlock } from "./design.ts";
import type { Plan } from "./plan.ts";
import { scoreOf, voicedOf } from "./score.ts";
import type { Songs } from "./sections.ts";
import { NONE, ONE } from "./units.ts";

export type { Arranged } from "./arrange-run.ts";

/** @hime5 nembrook.render-medley.arrange.part */
interface Part {
  readonly start: number;
  readonly end: number;
  readonly arranged: Arranged;
}

const endOf = (block: DesignBlock): number => block.at + block.bars;

const endOfRun = (run: readonly DesignBlock[]): number =>
  pipe(Arr.last(run), Option.match({ onNone: () => NONE, onSome: endOf }));

const label = (block: DesignBlock): string => `bar ${block.at + ONE}: ${block.song}`;

const trimmed = (
  blocks: readonly DesignBlock[],
): { readonly kept: readonly DesignBlock[]; readonly notes: readonly string[] } => {
  const kept: DesignBlock[] = [];
  const notes: string[] = [];
  for (const [index, block] of blocks.entries()) {
    const room = pipe(
      Arr.get(blocks, index + ONE),
      Option.match({ onNone: () => block.bars, onSome: (other) => other.at - block.at }),
    );
    if (room >= block.bars) {
      kept.push(block);
    } else if (room >= ONE) {
      kept.push({ ...block, bars: room });
      notes.push(`${label(block)} runs into the next section and is cut to ${room} bars`);
    } else {
      notes.push(`${label(block)} starts together with the next section and is left out`);
    }
  }
  return { kept, notes };
};

const runsOf = (blocks: readonly DesignBlock[]): readonly (readonly DesignBlock[])[] => {
  const runs: DesignBlock[][] = [];
  for (const block of blocks) {
    const open = pipe(
      Arr.last(runs),
      Option.filter((run) => endOfRun(run) === block.at),
    );
    Option.match(open, {
      onNone: () => {
        runs.push([block]);
      },
      onSome: (run) => {
        run.push(block);
      },
    });
  }
  return runs;
};

const within = (guest: DesignBlock, run: readonly DesignBlock[]): boolean =>
  pipe(
    Arr.head(run),
    Option.exists((first) => guest.at >= first.at && endOf(guest) <= endOfRun(run)),
  );

const shifted = (block: DesignBlock, start: number): DesignBlock => ({
  ...block,
  at: block.at - start,
});

const arrangedPart = (
  design: Design,
  context: { readonly songs: Songs; readonly guests: readonly DesignBlock[] },
  run: readonly DesignBlock[],
): Part => {
  const start = pipe(
    Arr.head(run),
    Option.match({ onNone: () => NONE, onSome: (first) => first.at }),
  );
  const end = endOfRun(run);
  const inside = pipe(
    context.guests,
    Arr.filter((guest) => within(guest, run)),
  );
  const part = {
    bpm: design.bpm,
    bars: end - start,
    blocks: pipe(
      [...run, ...inside],
      Arr.map((block) => shifted(block, start)),
    ),
  };
  return { start, end, arranged: arrangeRun(part, context.songs, start) };
};

const stepsOf = (bars: number): number => bars * STEPS_PER_BAR;

type Repaired = Plan["gate"]["repaired"];

const repairedOf = (parts: readonly Part[]): Repaired => {
  let all: Repaired = {};
  for (const part of parts) {
    all = Record.union(all, part.arranged.plan.gate.repaired, (before, after) => ({
      moved: before.moved + after.moved,
      dropped: before.dropped + after.dropped,
      total: before.total + after.total,
    }));
  }
  return all;
};

const mergedPlan = (design: Design, parts: readonly Part[]): Plan => {
  const hitsOf = (part: Part): Plan["hits"] =>
    pipe(
      part.arranged.plan.hits,
      Arr.map((hit) => ({ ...hit, bar: hit.bar + part.start })),
    );
  const voices = pipe(
    parts,
    Arr.flatMap((part) =>
      pipe(
        voicedOf(part.arranged.plan.notes),
        Arr.map((note) => ({ ...note, start: note.start + stepsOf(part.start) })),
      ),
    ),
  );
  return {
    bpm: design.bpm,
    bars: design.bars + ONE,
    endBar: design.bars,
    songs: pipe(
      parts,
      Arr.flatMap((part) =>
        pipe(
          part.arranged.plan.songs,
          Arr.map((song) => ({ ...song, start: song.start + part.start })),
        ),
      ),
    ),
    layers: pipe(
      parts,
      Arr.flatMap((part) =>
        pipe(
          part.arranged.plan.layers,
          Arr.map((layer) => ({ ...layer, at: layer.at + part.start })),
        ),
      ),
    ),
    hits: pipe(parts, Arr.flatMap(hitsOf)),
    notes: scoreOf(voices),
    gate: {
      clashes: Num.sumAll(
        pipe(
          parts,
          Arr.map((part) => part.arranged.plan.gate.clashes),
        ),
      ),
      repaired: repairedOf(parts),
    },
  };
};

export const arrange = (design: Design, songs: Songs): Arranged => {
  const { kept, notes } = trimmed(sectionsOf(design));
  const runs = runsOf(kept);
  const guests = guestsOf(design);
  const parts = pipe(
    runs,
    Arr.map((run) => arrangedPart(design, { songs, guests }, run)),
  );
  const orphans = pipe(
    guests,
    Arr.filter(
      (guest) =>
        !pipe(
          runs,
          Arr.some((run) => within(guest, run)),
        ),
    ),
    Arr.map((guest) => `${label(guest)} has no section underneath and is left out`),
  );
  const gaps = pipe(
    runs,
    Arr.zip(Arr.drop(runs, ONE)),
    Arr.map(
      ([before, after]) =>
        `bars ${endOfRun(before) + ONE}-${pipe(
          Arr.head(after),
          Option.match({ onNone: () => NONE, onSome: (block) => block.at }),
        )}: no section, silent`,
    ),
  );
  return {
    plan: mergedPlan(design, parts),
    problems: [
      ...notes,
      ...gaps,
      ...orphans,
      ...pipe(
        parts,
        Arr.flatMap((part) => part.arranged.problems),
      ),
    ],
  };
};
