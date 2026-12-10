import { Array as Arr, Record as Rec, Schema, pipe } from "effect";

import { JoinSchema, StackSchema } from "#/candidate/index.ts";
import { HotPartSchema, SongDataSchema, prepare } from "#/song/index.ts";
import type { SongData } from "#/song/index.ts";

import { hotPartsOf } from "./hot.ts";
import { joinsOf } from "./joins.ts";
import { rankedJoins, rankedStacks } from "./ranking.ts";
import { stacksOf } from "./stacks.ts";
import { subjectOf } from "./subject.ts";
import type { Subject } from "./subject.ts";
import { triplesOf } from "./triples.ts";

/** @hime5 nembrook.explore-songs.songbook.songbook-schema */
export const SongbookSchema = Schema.Struct({
  songs: Schema.Array(SongDataSchema),
  hot: Schema.Record(Schema.String, Schema.Array(HotPartSchema)),
  stacks: Schema.Array(StackSchema),
  joins: Schema.Array(JoinSchema),
});

export type Songbook = typeof SongbookSchema.Type;

const stacksAmong = (subjects: readonly Subject[]): Songbook["stacks"] => {
  const found = stacksOf(subjects);
  const songs = pipe(
    subjects,
    Arr.map((subject) => subject.song),
  );
  const pairs = pipe(
    found,
    Arr.map((item) => item.stack),
  );
  return rankedStacks({ triples: triplesOf({ songs, found }), pairs });
};

export const explore = (songs: readonly SongData[]): Songbook => {
  const subjects = pipe(songs, Arr.map(prepare), Arr.map(subjectOf));
  return {
    songs,
    hot: pipe(
      subjects,
      Arr.map((subject) => [subject.song.key, hotPartsOf(subject)] as const),
      Rec.fromEntries,
    ),
    stacks: stacksAmong(subjects),
    joins: rankedJoins(joinsOf(subjects)),
  };
};
