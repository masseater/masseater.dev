import type { Song } from "#/entities/song/index.ts";

import { boundsOf } from "./bounds.ts";
import type { Bound } from "./bounds.ts";
import { windowsOf } from "./windows.ts";
import type { Window } from "./windows.ts";

export interface Subject {
  readonly song: Song;
  readonly windows: readonly Window[];
  readonly bounds: readonly Bound[];
}

export interface Pairing {
  readonly host: Subject;
  readonly guest: Subject;
}

export const subjectOf = (song: Song): Subject => ({
  song,
  windows: windowsOf(song),
  bounds: boundsOf(song),
});
