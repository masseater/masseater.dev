import { Option, pipe } from "effect";
import { Command } from "effect/ui";

import { WriteDocs } from "#/api/index.ts";
import { SendRequest } from "#/ask-claude/index.ts";
import { deskOf } from "#/desk/index.ts";
import { TogglePlayback, timelineClips } from "#/preview-audio/index.ts";

import { TimelinePageDef } from "./definition.ts";
import { PROTOTYPE, Selection, TimelinePageEvents, seamPlayId } from "./messages.ts";
import { crossingOf, memoOf, noteWrites, prototypeText } from "./seams.ts";

/** @hime5 nembrook.seam-updates.start */
const START = 0;

/** @hime5 nembrook.seam-updates.around */
const AROUND = 2;

const clickedJoin = TimelinePageDef.update("ClickedJoin", (step, { id }) =>
  step.emit(TimelinePageEvents.Selected({ selection: Selection.Join({ id }) })),
);

const clickedJoinKind = TimelinePageDef.update("ClickedJoinKind", (step, { id, kind }) => {
  const writes = noteWrites({ step, id, kind: Option.some(kind) });
  return step.run(WriteDocs.make({ writes }).pipe(Command.asNoop));
});

const changedMemo = TimelinePageDef.update("ChangedMemo", (step, { id }) => {
  const writes = noteWrites({ step, id, kind: Option.none() });
  return step.run(WriteDocs.make({ writes }).pipe(Command.asNoop));
});

const clickedPlaySeam = TimelinePageDef.update("ClickedPlaySeam", (step, { id }) => {
  const desk = deskOf(step.queries);
  const crossing = pipe(
    desk,
    Option.flatMap(({ library, work }) => crossingOf({ library, ...work, id })),
  );
  if (Option.isNone(desk) || Option.isNone(crossing)) {
    return step.model;
  }
  const { at } = crossing.value.seam;
  const clips = timelineClips({
    find: desk.value.library.lookup,
    blocks: desk.value.work.blocks,
    bpm: step.props.project.bpm,
    from: Math.max(START, at - AROUND),
    to: at + AROUND,
  });
  return step.run(TogglePlayback.make({ id: seamPlayId(id), clips }));
});

const clickedAskSeam = TimelinePageDef.update("ClickedAskSeam", (step, { id }) => {
  const crossing = pipe(
    deskOf(step.queries),
    Option.flatMap(({ library, work }) => crossingOf({ library, ...work, id })),
  );
  if (Option.isNone(crossing)) {
    return step.model;
  }
  const memo = memoOf({ model: step.model, note: crossing.value.note });
  const text = prototypeText({ crossing: crossing.value, memo });
  const request = SendRequest.make({
    project: step.props.project.id,
    kind: PROTOTYPE,
    text,
    ref: id,
  });
  return step.run(request);
});

/**
 * @hime5 nembrook.seam-updates.seam-updates
 * @stability experimental
 */
export const seamUpdates = {
  ClickedJoin: clickedJoin,
  ClickedJoinKind: clickedJoinKind,
  UpdatedMemo: TimelinePageDef.update("UpdatedMemo", (step, { id, value }) =>
    step.evolve({ memoFor: id, memo: value }),
  ),
  ChangedMemo: changedMemo,
  ClickedPlaySeam: clickedPlaySeam,
  ClickedAskSeam: clickedAskSeam,
} as const;
