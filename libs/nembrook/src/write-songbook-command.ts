import { runMain } from "@r_masseater/node-repo/node-main";
import { Effect, FileSystem, Schema } from "effect";
import { Argument, Command, Flag } from "effect/cli";

import { SongbookSchema, explore } from "#/explore-songs/index.ts";
import { SongDataSchema } from "#/song/index.ts";

/** @hime5 nembrook.write-songbook-command.at-least-one */
const AT_LEAST_ONE = 1;

const decodeSong = Schema.decodeEffect(Schema.fromJsonString(SongDataSchema));

const encodeSongbook = Schema.encodeEffect(Schema.fromJsonString(SongbookSchema));

const readSong = Effect.fn("songbook.read")(function* readSong(file: string) {
  const fileSystem = yield* FileSystem.FileSystem;
  const text = yield* fileSystem.readFileString(file);
  return yield* decodeSong(text);
});

/** @hime5 nembrook.write-songbook-command.command */
const command = Command.make(
  "write-songbook",
  {
    out: Flag.String("out").pipe(Flag.withDescription("Where the songbook JSON is written")),
    songs: Argument.String("song").pipe(
      Argument.withDescription("Whole-song JSON files, in the order the page lists them"),
      Argument.atLeast(AT_LEAST_ONE),
    ),
  },
  ({ out, songs }) =>
    Effect.gen(function* writeSongbook() {
      const fileSystem = yield* FileSystem.FileSystem;
      const decoded = yield* Effect.forEach(songs, readSong, { concurrency: 1 });
      const songbook = yield* Effect.sync(() => explore(decoded)).pipe(
        Effect.withSpan("songbook.explore"),
      );
      const body = yield* encodeSongbook(songbook);
      yield* fileSystem.writeFileString(out, body);
    }),
);

export const runWriteSongbook = (): void => {
  command.pipe(Command.run({ version: "0.0.0" }), runMain("write-songbook"));
};
