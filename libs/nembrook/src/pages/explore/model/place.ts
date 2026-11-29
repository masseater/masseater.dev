import { Array as Arr, pipe } from "effect";

import { joinId, stackId } from "#/entities/candidate/index.ts";
import { addBlock, patchProject, totalBars } from "#/entities/project/index.ts";
import type { Block, Project } from "#/entities/project/index.ts";
import type { DocWrite } from "#/shared/api/index.ts";

import { Pick } from "./messages.ts";
import type { AnyPick } from "./messages.ts";

const BASE = 0;
const ONE = 1;
const JOIN_BARS = 4;

type Draft = Omit<Block, "id">;

type StackPick = typeof Pick.cases.Stack.Type;

type JoinPick = typeof Pick.cases.Join.Type;

const stacked = ({ songs, bars, chords }: StackPick, at: number): readonly Draft[] => {
  const from = stackId({ songs });
  const bed = pipe(
    songs,
    Arr.filter((placed) => placed.key === chords),
  );
  const voices = pipe(
    songs,
    Arr.filter((placed) => placed.key !== chords),
  );
  return pipe(
    [...bed, ...voices],
    Arr.map((placed, layer) => ({
      layer,
      song: placed.key,
      srcBar: placed.bar,
      bars,
      at,
      shift: placed.shift,
      from,
    })),
  );
};

const joined = (join: JoinPick, at: number): readonly Draft[] => {
  const from = joinId(join);
  const row = { layer: BASE, bars: JOIN_BARS, from } as const;
  return [
    {
      ...row,
      song: join.from.key,
      srcBar: Math.max(BASE, join.from.bar - JOIN_BARS),
      at,
      shift: BASE,
    },
    { ...row, song: join.to.key, srcBar: join.to.bar, at: at + JOIN_BARS, shift: join.shift },
  ];
};

/** @stability experimental */
export const placedWrites = ({
  pick,
  project,
  blocks,
}: Readonly<{
  pick: AnyPick;
  project: Project;
  blocks: readonly Block[];
}>): readonly DocWrite[] => {
  const at = totalBars(blocks);
  const drafts = Pick.match(pick, {
    Stack: (stack) => stacked(stack, at),
    Join: (join) => joined(join, at),
  });
  const layers = pipe(
    drafts,
    Arr.map((draft) => draft.layer + ONE),
    Arr.filter((count) => count > (project.layers ?? ONE)),
    Arr.takeRight(ONE),
    Arr.map((count) => patchProject({ id: project.id, patch: { layers: count } })),
  );
  return [
    ...pipe(
      drafts,
      Arr.map((block) => addBlock({ project: project.id, block })),
    ),
    ...layers,
  ];
};
