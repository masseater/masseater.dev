import { Option, pipe } from "effect";
import { AsyncResult } from "effect/reactivity";

import { GetSongbook, loadedLibrary } from "#/explore-songs/index.ts";
import type { Songbook } from "#/explore-songs/index.ts";
import { Playback, WatchPlayback } from "#/preview-audio/index.ts";
import type { AnyPlayback } from "#/preview-audio/index.ts";
import { WatchWork } from "#/project/index.ts";
import type { Project, Work } from "#/project/index.ts";
import type { Library } from "#/song/index.ts";

/** @hime5 nembrook.desk.desk.desk-owner */
export interface DeskOwner {
  readonly props: { readonly project: Project };
}

/**
 * @hime5 nembrook.desk.desk-queries
 * @stability experimental
 */
export const deskQueries = {
  songbook: { query: GetSongbook, args: () => ({}) },
  work: { query: WatchWork, args: ({ props }: DeskOwner) => ({ project: props.project.id }) },
  playback: { query: WatchPlayback, args: () => ({}) },
} as const;

/** @hime5 nembrook.desk.desk */
export interface Desk {
  readonly library: Library;
  readonly songbook: Songbook;
  readonly work: Work;
}

/**
 * @stability experimental
 * @hime5 nembrook.desk.desk.desk-results
 */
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
