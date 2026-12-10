import { Array as Arr, Option, pipe } from "effect";
import { Html } from "effect/ui/html";

import { deskQueries } from "#/desk/index.ts";
import type { Desk } from "#/desk/index.ts";
import type { Block } from "#/project/index.ts";
import type { Song } from "#/song/index.ts";

import {
  TimelinePageEvents,
  TimelinePageMessage,
  TimelinePageModel,
  TimelinePageProps,
} from "./messages.ts";

/**
 * @hime5 nembrook.definition.timeline-page-def
 * @stability experimental
 */
export const TimelinePageDef = Html.component({
  name: "TimelinePage",
  props: TimelinePageProps,
  model: TimelinePageModel,
  message: TimelinePageMessage,
  events: TimelinePageEvents,
  queries: deskQueries,
});

export type Loaded = Pick<Desk, "library" | "work">;

/** @hime5 nembrook.timeline.model.definition.picked */
export interface Picked extends Loaded {
  readonly block: Block;
  readonly song: Song;
}

export const pickedOf = ({
  desk,
  id,
}: Readonly<{ desk: Option.Option<Loaded>; id: string }>): Option.Option<Picked> => {
  const block = pipe(
    desk,
    Option.flatMap(({ work }) => Arr.findFirst(work.blocks, (candidate) => candidate.id === id)),
  );
  const song = pipe(
    Option.all({ desk, block }),
    Option.flatMap((found) => found.desk.library.lookup(found.block.song)),
  );
  return pipe(
    Option.all({ desk, block, song }),
    Option.map((found) => ({
      library: found.desk.library,
      work: found.desk.work,
      block: found.block,
      song: found.song,
    })),
  );
};
