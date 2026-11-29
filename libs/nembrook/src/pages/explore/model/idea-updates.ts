import { Command } from "@effect/ui";
import { Option, String as Str } from "effect";

import { addIdea, removeIdea } from "#/entities/project/index.ts";
import { SendRequest } from "#/features/ask-claude/index.ts";
import { loadedLibrary } from "#/features/explore-songs/index.ts";
import { InterpretIdea, ideaOf, promptOf } from "#/features/pitch-idea/index.ts";
import { WriteDocs } from "#/shared/api/index.ts";

import { ExplorePageDef } from "./definition.ts";
import { ExplorePageMessage, IDEA } from "./messages.ts";

const submittedIdea = ExplorePageDef.update("SubmittedIdea", (step) => {
  const text = Str.trim(step.model.idea);
  const library = loadedLibrary(step.queries.songbook);
  if (Str.isEmpty(text) || step.model.busy || Option.isNone(library)) {
    return step.model;
  }
  const asked = InterpretIdea.make({ prompt: promptOf({ text, library: library.value }) }).pipe(
    Command.map((answer) => ExplorePageMessage.CompletedInterpretIdea({ text, answer })),
  );
  return step.evolve({ busy: true }).run(asked);
});

const completedInterpretIdea = ExplorePageDef.update(
  "CompletedInterpretIdea",
  (step, { text, answer }) => {
    const library = loadedLibrary(step.queries.songbook);
    if (Option.isNone(library)) {
      return step.evolve({ busy: false });
    }
    const idea = ideaOf({ text, answer, library: library.value });
    const write = addIdea({ project: step.props.project.id, idea });
    const kind = { text: step.model.kind, stack: "stack", join: "join" } as const;
    return step
      .evolve({ idea: "", busy: false, kind: kind[idea.kind] })
      .run(WriteDocs.make({ writes: [write] }).pipe(Command.asNoop));
  },
);

const clickedDropIdea = ExplorePageDef.update("ClickedDropIdea", (step, { id }) => {
  const write = removeIdea({ project: step.props.project.id, id });
  return step.run(WriteDocs.make({ writes: [write] }).pipe(Command.asNoop));
});

const clickedAskIdea = ExplorePageDef.update("ClickedAskIdea", (step, { id, text }) => {
  const request = SendRequest.make({
    project: step.props.project.id,
    kind: IDEA,
    text: `つなぎの案を候補にしてほしい。${text}`,
    ref: id,
  });
  return step.run(request);
});

/** @stability experimental */
export const ideaUpdates = {
  SubmittedIdea: submittedIdea,
  CompletedInterpretIdea: completedInterpretIdea,
  ClickedDropIdea: clickedDropIdea,
  ClickedAskIdea: clickedAskIdea,
} as const;
