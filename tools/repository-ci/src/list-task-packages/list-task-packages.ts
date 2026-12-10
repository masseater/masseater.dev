import { mustSucceed, writeOutputs } from "@r_masseater/node-repo/github-workflow";
import {
  Array as Arr,
  Effect,
  FileSystem,
  Option,
  Path,
  Record as Rec,
  Schema,
  String as Str,
  pipe,
} from "effect";
import { Argument, Command, Flag } from "effect/cli";

import { nameOf, workspace } from "#/workspace/index.ts";
import type { Tasks } from "#/workspace/index.ts";

import { selectEntries } from "./select-entries.ts";

/** @hime5 repository-ci.list-task-packages.finally */
const FINALLY = ":finally";

/** @hime5 repository-ci.list-task-packages.deploy */
const DEPLOY = ":deploy";

/** @hime5 repository-ci.list-task-packages.persist */
const PERSIST = ":persist";

/** @hime5 repository-ci.list-task-packages.items */
const ITEMS = ":items";

/** @hime5 repository-ci.list-task-packages.items-output */
const ITEMS_OUTPUT = "items=";

/** @hime5 repository-ci.list-task-packages.no-item */
const NO_ITEM = "";

/** @hime5 repository-ci.list-task-packages.entry */
const Entry = Schema.Struct({
  name: Schema.String,
  key: Schema.String,
  directory: Schema.String,
  item: Schema.String,
  finally: Schema.Boolean,
  deploy: Schema.Boolean,
  persist: Schema.Boolean,
});

/** @hime5 repository-ci.list-task-packages.entries */
const Entries = Entry.pipe(Schema.Array, Schema.fromJsonString);

/** @hime5 repository-ci.list-task-packages.items-schema */
const Items = Schema.String.pipe(Schema.Array, Schema.fromJsonString);

const definesIn =
  (tasks: Tasks) =>
  (directory: string, name: string): boolean =>
    pipe(
      Rec.values(tasks),
      Arr.some((entry) => entry.package === directory && entry.name === name),
    );

const itemsOutput = (text: string): Option.Option<string> =>
  pipe(
    Str.split(text, "\n"),
    Arr.findLast(Str.startsWith(ITEMS_OUTPUT)),
    Option.map(Str.slice(ITEMS_OUTPUT.length)),
  );

const itemsOf = Effect.fn("itemsOf")(function* itemsOf(
  root: string,
  directory: string,
  task: string,
) {
  const fileSystem = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const filter = path.relative(path.resolve(), path.join(root, directory));
  const scratch = yield* fileSystem.makeTempDirectoryScoped();
  const output = path.join(scratch, "output");
  yield* fileSystem.writeFileString(output, "");
  yield* mustSucceed({
    command: "vp",
    args: ["run", "--filter", filter, `${task}${ITEMS}`],
    env: { GITHUB_OUTPUT: output },
  });
  const text = yield* fileSystem.readFileString(output);
  return yield* pipe(
    itemsOutput(text),
    Option.match({
      onNone: (): Effect.Effect<readonly string[]> =>
        Effect.die(`${directory} ran ${task}${ITEMS} but wrote no items output`),
      onSome: Schema.decodeEffect(Items),
    }),
  );
});

const keyOf = (name: string, item: string): string =>
  pipe(
    Option.liftPredicate(item, Str.isNonEmpty),
    Option.match({ onNone: () => name, onSome: (value) => `${name}-${value}` }),
  );

const entriesOf = Effect.fn("entriesOf")(function* entriesOf(
  { root, tasks }: Readonly<{ root: string; tasks: Tasks }>,
  task: string,
  directory: string,
) {
  const defines = definesIn(tasks);
  const name = nameOf(directory);
  const entryOf = (item: string): typeof Entry.Type => ({
    name,
    key: keyOf(name, item),
    directory,
    item,
    finally: defines(directory, `${task}${FINALLY}`),
    deploy: defines(directory, `${task}${DEPLOY}`),
    persist: defines(directory, `${task}${PERSIST}`),
  });
  if (defines(directory, `${task}${ITEMS}`)) {
    const items = yield* Effect.scoped(itemsOf(root, directory, task));
    return pipe(items, Arr.map(entryOf));
  }
  return [entryOf(NO_ITEM)];
});

/** @hime5 repository-ci.list-task-packages.command */
const command = Command.make(
  "task-packages",
  { task: Argument.String("task"), only: Flag.String("only").pipe(Flag.withDefault(NO_ITEM)) },
  ({ task, only }) =>
    Effect.gen(function* taskPackages() {
      const { workspaceRoot, tasks } = yield* workspace;
      const defining = pipe(
        Rec.values(tasks),
        Arr.filter(({ name }) => name === task),
        Arr.map(({ package: directory }) => directory),
      );
      const found = yield* Effect.forEach(
        defining,
        (directory) => entriesOf({ root: workspaceRoot, tasks }, task, directory),
        {
          concurrency: 1,
        },
      );
      const entries = yield* Schema.encodeEffect(Entries)(selectEntries(Arr.flatten(found), only));
      yield* writeOutputs({ packages: entries });
    }),
);

/**
 * @hime5 repository-ci.list-task-packages.list-task-packages
 * @internal
 */
export const listTaskPackages = Command.run(command, { version: "0.0.0" });
