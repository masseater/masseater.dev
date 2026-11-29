import { Option, pipe } from "effect";
import { AsyncResult } from "effect/reactivity";

import { WatchWork } from "#/entities/project/index.ts";
import type { Project, Work } from "#/entities/project/index.ts";
import type { Library } from "#/entities/song/index.ts";
import { GetSongbook, loadedLibrary } from "#/features/explore-songs/index.ts";
import type { Songbook } from "#/features/explore-songs/index.ts";
import { Playback, WatchPlayback } from "#/features/preview-audio/index.ts";
import type { AnyPlayback } from "#/features/preview-audio/index.ts";

export interface DeskOwner {
  readonly props: { readonly project: Project };
}

/** @stability experimental */
export const deskQueries = {
  songbook: { query: GetSongbook, args: () => ({}) },
  work: { query: WatchWork, args: ({ props }: DeskOwner) => ({ project: props.project.id }) },
  playback: { query: WatchPlayback, args: () => ({}) },
} as const;

export interface Desk {
  readonly library: Library;
  readonly songbook: Songbook;
  readonly work: Work;
}

/** @stability experimental */
export interface DeskResults {
  readonly songbook: AsyncResult.AsyncResult<Songbook, string>;
  readonly work: AsyncResult.AsyncResult<Work>;
}

/** @stability experimental */
export const deskOf = ({ songbook, work }: DeskResults): Option.Option<Desk> =>
  Option.all({
    library: loadedLibrary(songbook),
    songbook: AsyncResult.value(songbook),
    work: AsyncResult.value(work),
  });

/** @stability experimental */
export const playbackOf = ({
  playback,
}: Readonly<{ playback: AsyncResult.AsyncResult<AnyPlayback> }>): AnyPlayback =>
  pipe(
    AsyncResult.value(playback),
    Option.getOrElse(() => Playback.Idle()),
  );
