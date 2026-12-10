import { Array as Arr, Option, pipe } from "effect";
import { AsyncResult } from "effect/reactivity";
import { Command } from "effect/ui";

import { WriteDocs } from "#/api/index.ts";
import { loadedLibrary } from "#/explore-songs/index.ts";
import { TogglePlayback } from "#/preview-audio/index.ts";

import { ExplorePageDef } from "./definition.ts";
import { pickClips } from "./listen.ts";
import { ExplorePageEvents, ExplorePageMessage } from "./messages.ts";
import { placedWrites } from "./place.ts";

const clickedListen = ExplorePageDef.update("ClickedListen", (step, { pick }) => {
  const library = loadedLibrary(step.queries.songbook);
  if (Option.isNone(library)) {
    return step.model;
  }
  const clips = pickClips({ pick, library: library.value, bpm: step.props.project.bpm });
  return step.run(TogglePlayback.make({ id: pick.play, clips }));
});

const clickedPlace = ExplorePageDef.update("ClickedPlace", (step, { pick }) => {
  const work = AsyncResult.value(step.queries.work);
  if (Option.isNone(work)) {
    return step.model;
  }
  const writes = placedWrites({ pick, project: step.props.project, blocks: work.value.blocks });
  const placed = WriteDocs.make({ writes }).pipe(
    Command.map(({ ids }) => ExplorePageMessage.CompletedPlace({ ids })),
  );
  return step.run(placed);
});

const completedPlace = ExplorePageDef.update("CompletedPlace", (step, { ids }) =>
  pipe(
    Arr.head(ids),
    Option.match({
      onNone: () => step.model,
      onSome: (block) => step.emit(ExplorePageEvents.Placed({ block })),
    }),
  ),
);

/**
 * @hime5 nembrook.pick-updates.pick-updates
 * @stability experimental
 */
export const pickUpdates = {
  ClickedListen: clickedListen,
  ClickedPlace: clickedPlace,
  CompletedPlace: completedPlace,
} as const;
