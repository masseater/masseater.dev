import { writeOutputs } from "@r_masseater/node-repo/github-workflow";
import { Array as Arr, Effect, Record as Rec, Schema, pipe } from "effect";
import { Argument, Command, Flag } from "effect/cli";

import { nameOf, workspace } from "#/workspace/index.ts";

import { selectEntries } from "./select-entries.ts";

/** @hime5 repository-ci.list-task-packages.persist */
const PERSIST = ":persist";

/** @hime5 repository-ci.list-task-packages.every */
const EVERY = "";

/** @hime5 repository-ci.list-task-packages.entry */
const Entry = Schema.Struct({
  name: Schema.String,
  directory: Schema.String,
  persist: Schema.Boolean,
});

/** @hime5 repository-ci.list-task-packages.entries */
const Entries = Entry.pipe(Schema.Array, Schema.fromJsonString);

/** @hime5 repository-ci.list-task-packages.command */
const command = Command.make(
  "task-packages",
  { task: Argument.String("task"), only: Flag.String("only").pipe(Flag.withDefault(EVERY)) },
  ({ task, only }) =>
    Effect.gen(function* taskPackages() {
      const { tasks } = yield* workspace;
      const directoriesOf = (name: string): readonly string[] =>
        pipe(
          Rec.values(tasks),
          Arr.filter((entry) => entry.name === name),
          Arr.map(({ package: directory }) => directory),
        );
      const persisting = directoriesOf(`${task}${PERSIST}`);
      const found = pipe(
        directoriesOf(task),
        Arr.map((directory): typeof Entry.Type => ({
          name: nameOf(directory),
          directory,
          persist: Arr.contains(persisting, directory),
        })),
      );
      const packages = yield* Schema.encodeEffect(Entries)(selectEntries(found, only));
      yield* writeOutputs({ packages });
    }),
);

/**
 * @hime5 repository-ci.list-task-packages.list-task-packages
 * @internal
 */
export const listTaskPackages = Command.run(command, { version: "0.0.0" });
