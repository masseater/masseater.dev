import { Boolean as Bool, Option, pipe } from "effect";
import { AsyncResult } from "effect/reactivity";

import { totalBars } from "#/entities/project/index.ts";
import {
  StopPlayback,
  TogglePlayback,
  isActive,
  timelineClips,
} from "#/features/preview-audio/index.ts";
import { deskOf } from "#/widgets/desk/index.ts";

import { TimelinePageDef } from "./definition.ts";
import { TIMELINE } from "./messages.ts";

const START = 0;

const clickedPlayAll = TimelinePageDef.update("ClickedPlayAll", (step) => {
  const desk = deskOf(step.queries);
  if (Option.isNone(desk)) {
    return step.model;
  }
  const { library, work } = desk.value;
  const clips = timelineClips({
    find: library.lookup,
    blocks: work.blocks,
    bpm: step.props.project.bpm,
    from: step.model.from,
    to: totalBars(work.blocks),
  });
  return step.run(TogglePlayback.make({ id: TIMELINE, clips }));
});

const clickedBar = TimelinePageDef.update("ClickedBar", (step, { bar }) => {
  const total = pipe(
    AsyncResult.value(step.queries.work),
    Option.map((work) => totalBars(work.blocks)),
    Option.getOrElse(() => START),
  );
  const from = Bool.match(bar >= total || bar === step.model.from, {
    onFalse: () => bar,
    onTrue: () => START,
  });
  const playing = pipe(
    AsyncResult.value(step.queries.playback),
    Option.exists((playback) => isActive({ playback, id: TIMELINE })),
  );
  if (playing) {
    return step.evolve({ from }).run(StopPlayback.make());
  }
  return step.evolve({ from });
});

/** @stability experimental */
export const transportUpdates = {
  ClickedPlayAll: clickedPlayAll,
  ClickedBar: clickedBar,
} as const;
