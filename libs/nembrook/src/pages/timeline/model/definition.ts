import { Html } from "@effect/ui/html";
import { Array as Arr, Option, pipe } from "effect";

import type { Block } from "#/entities/project/index.ts";
import type { Song } from "#/entities/song/index.ts";
import { deskQueries } from "#/widgets/desk/index.ts";
import type { Desk } from "#/widgets/desk/index.ts";

import {
  TimelinePageEvents,
  TimelinePageMessage,
  TimelinePageModel,
  TimelinePageProps,
} from "./messages.ts";

/** @stability experimental */
export const TimelinePageDef = Html.component({
  name: "TimelinePage",
  props: TimelinePageProps,
  model: TimelinePageModel,
  message: TimelinePageMessage,
  events: TimelinePageEvents,
  queries: deskQueries,
});

type Loaded = Pick<Desk, "library" | "work">;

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
