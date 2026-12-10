import { Array as Arr, Option, pipe } from "effect";
import { AsyncResult } from "effect/reactivity";
import { Command } from "effect/ui";

import { WriteDocs } from "#/api/index.ts";
import { deskOf } from "#/desk/index.ts";
import { TogglePlayback, timelineClips } from "#/preview-audio/index.ts";
import {
  addBlock,
  endOf,
  layerCount,
  patchProject,
  removeBlock,
  saveBlock,
  totalBars,
} from "#/project/index.ts";

import { TimelinePageDef, pickedOf } from "./definition.ts";
import { NEW_BARS, hottestBar, stepped } from "./grid.ts";
import {
  Selection,
  TimelinePageEvents,
  TimelinePageMessage,
  blockPlayId,
  blockSelected,
} from "./messages.ts";

/** @hime5 nembrook.block-updates.base-layer */
const BASE_LAYER = 0;

/** @hime5 nembrook.block-updates.no-shift */
const NO_SHIFT = 0;

/** @hime5 nembrook.block-updates.one */
const ONE = 1;

/** @hime5 nembrook.block-updates.no-pointer */
const NO_POINTER = "";

const submittedAddBlock = TimelinePageDef.update("SubmittedAddBlock", (step, { song }) => {
  const desk = deskOf(step.queries);
  if (Option.isNone(desk) || Option.isNone(desk.value.library.lookup(song))) {
    return step.model;
  }
  const { library, work } = desk.value;
  const block = {
    layer: BASE_LAYER,
    song,
    srcBar: hottestBar(library.hot(song)),
    bars: NEW_BARS,
    at: totalBars(work.blocks),
    shift: NO_SHIFT,
  };
  const write = addBlock({ project: step.props.project.id, block });
  const added = WriteDocs.make({ writes: [write] }).pipe(
    Command.map(({ ids }) => TimelinePageMessage.CompletedAddBlock({ ids })),
  );
  return step.run(added);
});

const completedAddBlock = TimelinePageDef.update("CompletedAddBlock", (step, { ids }) =>
  pipe(
    Arr.head(ids),
    Option.match({ onNone: () => step.model, onSome: (id) => step.emit(blockSelected(id)) }),
  ),
);

const clickedAddLayer = TimelinePageDef.update("ClickedAddLayer", (step) => {
  const work = AsyncResult.value(step.queries.work);
  if (Option.isNone(work)) {
    return step.model;
  }
  const { project } = step.props;
  const layers = layerCount({ project, blocks: work.value.blocks }) + ONE;
  const write = patchProject({ id: project.id, patch: { layers } });
  return step.run(WriteDocs.make({ writes: [write] }).pipe(Command.asNoop));
});

const clickedStep = TimelinePageDef.update("ClickedStep", (step, { id, field, delta }) => {
  const picked = pickedOf({ desk: deskOf(step.queries), id });
  if (Option.isNone(picked)) {
    return step.model;
  }
  const { block, song, work } = picked.value;
  const { project } = step.props;
  const layers = layerCount({ project, blocks: work.blocks });
  const next = stepped({ block, song, layers, field, delta });
  const write = saveBlock({ project: project.id, block: next });
  return step.run(WriteDocs.make({ writes: [write] }).pipe(Command.asNoop));
});

const clickedPlayBlock = TimelinePageDef.update("ClickedPlayBlock", (step, { id }) => {
  const picked = pickedOf({ desk: deskOf(step.queries), id });
  if (Option.isNone(picked)) {
    return step.model;
  }
  const { block, library, work } = picked.value;
  const clips = timelineClips({
    find: library.lookup,
    blocks: work.blocks,
    bpm: step.props.project.bpm,
    from: block.at,
    to: endOf(block),
  });
  return step.run(TogglePlayback.make({ id: blockPlayId(id), clips }));
});

const clickedDeleteBlock = TimelinePageDef.update("ClickedDeleteBlock", (step, { id }) => {
  const write = removeBlock({ project: step.props.project.id, id });
  return step
    .run(WriteDocs.make({ writes: [write] }).pipe(Command.asNoop))
    .emit(TimelinePageEvents.Selected({ selection: Selection.Nothing() }));
});

const clickedBlock = TimelinePageDef.update("ClickedBlock", (step, { id, pointerType }) => {
  if (pointerType !== NO_POINTER) {
    return step.model;
  }
  return step.emit(blockSelected(id));
});

/**
 * @hime5 nembrook.block-updates.block-updates
 * @stability experimental
 */
export const blockUpdates = {
  SubmittedAddBlock: submittedAddBlock,
  CompletedAddBlock: completedAddBlock,
  ClickedAddLayer: clickedAddLayer,
  ClickedStep: clickedStep,
  ClickedPlayBlock: clickedPlayBlock,
  ClickedDeleteBlock: clickedDeleteBlock,
  ClickedBlock: clickedBlock,
} as const;
