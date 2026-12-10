import { Array as Arr, Option, Schema, pipe } from "effect";

import { preparedOf } from "./describe.ts";
import type { Song, SongData } from "./song.ts";

/** @hime5 nembrook.song.library.hot-part-schema */
export const HotPartSchema = Schema.Struct({
  bar: Schema.Int,
  bars: Schema.Int,
  heat: Schema.Finite,
});

export type HotPart = typeof HotPartSchema.Type;

/** @hime5 nembrook.song.library.library-source */
export interface LibrarySource {
  readonly songs: readonly SongData[];
  readonly hot: Readonly<Record<string, readonly HotPart[]>>;
}

/** @hime5 nembrook.song.library */
export interface Library {
  readonly songs: readonly Song[];
  readonly lookup: (key: string) => Option.Option<Song>;
  readonly hot: (key: string) => readonly HotPart[];
}

/** @hime5 nembrook.library.built */
const built = new WeakMap<LibrarySource, Library>();

const build = (source: LibrarySource): Library => {
  const songs = pipe(source.songs, Arr.map(preparedOf));
  const byKey = new Map(
    pipe(
      songs,
      Arr.map((song) => [song.key, song] as const),
    ),
  );
  return {
    songs,
    lookup: (key) => Option.fromNullishOr(byKey.get(key)),
    hot: (key) => source.hot[key] ?? [],
  };
};

export const libraryOf = (source: LibrarySource): Library =>
  built.getOrInsertComputed(source, build);

export const listedSongs = ({
  library,
  keys,
}: Readonly<{ library: Library; keys: readonly string[] }>): readonly Song[] => {
  const listed = pipe(
    keys,
    Arr.map((key) => library.lookup(key)),
    Arr.getSomes,
  );
  if (Arr.isReadonlyArrayNonEmpty(listed)) {
    return listed;
  }
  return library.songs;
};
