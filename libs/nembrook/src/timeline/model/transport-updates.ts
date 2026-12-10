import { Boolean as Bool, Option, pipe } from "effect";
import { AsyncResult } from "effect/reactivity";
import { Command } from "effect/ui";

import { deskOf } from "#/desk/index.ts";
import {
  StopPlayback,
  TogglePlayback,
  isActive,
  renderedClips,
  timelineClips,
} from "#/preview-audio/index.ts";
import { barsToSeconds, totalBars } from "#/project/index.ts";
import { RenderMidi } from "#/render-medley/index.ts";

import { TimelinePageDef } from "./definition.ts";
import { TIMELINE, TIMELINE_MIDI, TimelinePageMessage } from "./messages.ts";
import { midiDesign, midiKey } from "./midi-design.ts";

/** @hime5 nembrook.transport-updates.start */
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

const clickedPlayMidi = TimelinePageDef.update("ClickedPlayMidi", (step) => {
  const playing = pipe(
    AsyncResult.value(step.queries.playback),
    Option.exists((playback) => isActive({ playback, id: TIMELINE_MIDI })),
  );
  const desk = deskOf(step.queries);
  if (playing) {
    return step.run(StopPlayback.make());
  }
  if (Option.isNone(desk) || step.model.building) {
    return step.model;
  }
  const design = midiDesign({ blocks: desk.value.work.blocks, bpm: step.props.project.bpm });
  const rendered = RenderMidi.make({ key: midiKey(design), design }).pipe(
    Command.match({
      onSuccess: (done) => TimelinePageMessage.RenderedMidi(done),
      onFailure: (reason) => TimelinePageMessage.FailedMidi({ reason }),
    }),
  );
  return step.evolve({ building: true, note: "", problems: [], roll: [] }).run(rendered);
});

const builtNote = (built: number, reused: number): string =>
  Bool.match(built === START, {
    onFalse: () => `${built} 区間を作り直し、${reused} 区間は保存済みの音を使いました`,
    onTrue: () => "",
  });

const renderedMidi = TimelinePageDef.update("RenderedMidi", (step, done) => {
  const from = barsToSeconds({ bars: step.model.from, bpm: step.props.project.bpm });
  const { key, problems, built, reused, roll } = done;
  return step
    .evolve({ building: false, note: builtNote(built, reused), problems, roll })
    .run(TogglePlayback.make({ id: TIMELINE_MIDI, clips: renderedClips({ key, from }) }));
});

const preparedNote = (built: number): string =>
  Bool.match(built === START, {
    onFalse: () => `${built} 区間の音を先に作りました`,
    onTrue: () => "",
  });

const settledTable = TimelinePageDef.update("SettledTable", (step, { key, design }) => {
  const idle = pipe(
    AsyncResult.value(step.queries.playback),
    Option.exists((playback) => !isActive({ playback, id: TIMELINE_MIDI })),
  );
  if (step.model.building || !idle) {
    return step.model;
  }
  const prepared = RenderMidi.make({ key, design }).pipe(
    Command.match({
      onSuccess: (done) => TimelinePageMessage.PreparedMidi(done),
      onFailure: (reason) => TimelinePageMessage.FailedMidi({ reason }),
    }),
  );
  return step.run(prepared);
});

const preparedMidi = TimelinePageDef.update("PreparedMidi", (step, done) =>
  step.evolve({
    note: preparedNote(done.built),
    problems: done.problems,
    roll: done.roll,
  }),
);

const failedMidi = TimelinePageDef.update("FailedMidi", (step, { reason }) =>
  step.evolve({ building: false, note: reason, problems: [], roll: [] }),
);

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
    Option.exists(
      (playback) =>
        isActive({ playback, id: TIMELINE }) || isActive({ playback, id: TIMELINE_MIDI }),
    ),
  );
  if (playing) {
    return step.evolve({ from }).run(StopPlayback.make());
  }
  return step.evolve({ from });
});

/**
 * @hime5 nembrook.transport-updates.transport-updates
 * @stability experimental
 */
export const transportUpdates = {
  ClickedPlayAll: clickedPlayAll,
  ClickedPlayMidi: clickedPlayMidi,
  RenderedMidi: renderedMidi,
  SettledTable: settledTable,
  PreparedMidi: preparedMidi,
  FailedMidi: failedMidi,
  ClickedBar: clickedBar,
} as const;
