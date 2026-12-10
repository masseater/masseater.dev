import { Option, pipe } from "effect";
import { Command } from "effect/ui";

import type { DocWrite } from "#/api/index.ts";
import { WriteDocs } from "#/api/index.ts";
import { deskOf } from "#/desk/index.ts";
import { layerCount, saveBlock } from "#/project/index.ts";
import type { Project } from "#/project/index.ts";

import { TimelinePageDef, pickedOf } from "./definition.ts";
import type { Picked } from "./definition.ts";
import { dropped, hasMoved, stepsOf } from "./grid.ts";
import { Drag, blockSelected } from "./messages.ts";

/** @hime5 nembrook.drag-updates.primary */
const PRIMARY = 0;

/** @hime5 nembrook.drag-updates.still */
const STILL = 0;
const isHeld = Drag.is("Held");

const landed = (
  { block, work }: Picked,
  project: Project,
  steps: Readonly<{ bars: number; lanes: number }>,
): DocWrite => {
  const layers = layerCount({ project, blocks: work.blocks });
  return saveBlock({ project: project.id, block: dropped({ block, layers, ...steps }) });
};

const pressedBlock = TimelinePageDef.update("PressedBlock", (step, { id, x, y, button }) => {
  if (button !== PRIMARY) {
    return step.model;
  }
  return step.evolve({ drag: Drag.Held({ id, x, y, dx: STILL, dy: STILL, moved: false }) });
});

const movedPointer = TimelinePageDef.update("MovedPointer", (step, { x, y }) => {
  const { drag } = step.model;
  if (!isHeld(drag)) {
    return step.model;
  }
  const dx = x - drag.x;
  const dy = y - drag.y;
  const moved = drag.moved || hasMoved({ dx, dy });
  return step.evolve({ drag: Drag.Held({ ...drag, dx, dy, moved }) });
});

const releasedPointer = TimelinePageDef.update("ReleasedPointer", (step) => {
  const { drag } = step.model;
  if (!isHeld(drag)) {
    return step.model;
  }
  const released = step.evolve({ drag: Drag.Idle() }).emit(blockSelected(drag.id));
  const picked = pipe(
    pickedOf({ desk: deskOf(step.queries), id: drag.id }),
    Option.filter(() => drag.moved),
  );
  if (Option.isNone(picked)) {
    return released;
  }
  const write = landed(picked.value, step.props.project, stepsOf(drag));
  return released.run(WriteDocs.make({ writes: [write] }).pipe(Command.asNoop));
});

/**
 * @hime5 nembrook.drag-updates.drag-updates
 * @stability experimental
 */
export const dragUpdates = {
  PressedBlock: pressedBlock,
  MovedPointer: movedPointer,
  ReleasedPointer: releasedPointer,
  CancelledPointer: TimelinePageDef.update("CancelledPointer", (step) =>
    step.evolve({ drag: Drag.Idle() }),
  ),
} as const;
