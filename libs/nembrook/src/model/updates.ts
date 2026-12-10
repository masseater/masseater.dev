import { Array as Arr, Option, String as Str, pipe, Number as Num } from "effect";
import { Command } from "effect/ui";

import { WriteDocs } from "#/api/index.ts";
import { StopPlayback } from "#/preview-audio/index.ts";
import { addProject, patchProject } from "#/project/index.ts";
import { Selection } from "#/timeline/index.ts";

import { NembrookDef, currentProject } from "./definition.ts";
import { NembrookMessage } from "./messages.ts";

/** @hime5 nembrook.updates.new */
const NEW = { bpm: 170, layers: 2 } as const;

/** @hime5 nembrook.updates.bpm */
const BPM = { least: 60, most: 240 } as const;

const submittedProject = NembrookDef.update("SubmittedProject", (step) => {
  const name = Str.trim(step.model.name);
  if (Str.isEmpty(name)) {
    return step.model;
  }
  const write = addProject({ name, ...NEW });
  const added = WriteDocs.make({ writes: [write] }).pipe(
    Command.map(({ ids }) => NembrookMessage.CompletedAddProject({ ids })),
  );
  return step.run(added);
});

const completedAddProject = NembrookDef.update("CompletedAddProject", (step, { ids }) =>
  pipe(
    Arr.head(ids),
    Option.match({
      onNone: () => step.model,
      onSome: (project) =>
        step.evolve({ project, creating: false, name: "", selection: Selection.Nothing() }),
    }),
  ),
);

const changedBpm = NembrookDef.update("ChangedBpm", (step) => {
  const bpm = Math.round(Number(step.model.bpm));
  const project = currentProject({ projects: step.queries.projects, id: step.model.project });
  const settled = step.evolve({ typingBpm: false });
  if (Option.isNone(project) || !Num.between(bpm, { minimum: BPM.least, maximum: BPM.most })) {
    return settled;
  }
  const write = patchProject({ id: project.value.id, patch: { bpm } });
  return settled.run(WriteDocs.make({ writes: [write] }).pipe(Command.asNoop), StopPlayback.make());
});

const changedProjects = NembrookDef.update("ChangedProjects", (step) =>
  pipe(
    currentProject({ projects: step.queries.projects, id: step.model.project }),
    Option.match({
      onNone: () => step.model,
      onSome: (project) => step.evolve({ project: project.id }),
    }),
  ),
);

/**
 * @hime5 nembrook.updates.nembrook-updates
 * @stability experimental
 */
export const nembrookUpdates = {
  ChangedProjects: changedProjects,
  ClickedTab: NembrookDef.update("ClickedTab", (step, { tab }) =>
    step.evolve({ tab }).run(StopPlayback.make()),
  ),
  ChangedProject: NembrookDef.update("ChangedProject", (step, { id }) =>
    step
      .evolve({ project: id, typingBpm: false, selection: Selection.Nothing() })
      .run(StopPlayback.make()),
  ),
  ClickedNewProject: NembrookDef.update("ClickedNewProject", (step) =>
    step.evolve({ creating: true, name: "" }),
  ),
  UpdatedName: NembrookDef.update("UpdatedName", (step, { value }) => step.evolve({ name: value })),
  SubmittedProject: submittedProject,
  CompletedAddProject: completedAddProject,
  UpdatedBpm: NembrookDef.update("UpdatedBpm", (step, { value }) =>
    step.evolve({ typingBpm: true, bpm: value }),
  ),
  ChangedBpm: changedBpm,
  PlacedCandidate: NembrookDef.update("PlacedCandidate", (step, { block }) =>
    step.evolve({ tab: "timeline", selection: Selection.Block({ id: block }) }),
  ),
  SelectedTimeline: NembrookDef.update("SelectedTimeline", (step, { selection }) =>
    step.evolve({ selection }),
  ),
} as const;
