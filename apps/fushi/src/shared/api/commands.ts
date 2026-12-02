import { Array as Arr, Effect, Option, Schema, String as Str, pipe } from "effect";

const taggedError = Schema.TaggedError;

export class CommandFailed extends taggedError<CommandFailed, { readonly brand: unique symbol }>()(
  "CommandFailed",
  { message: Schema.String },
  { identifier: "CommandFailed" },
) {}

const LIBRARY = "library.json";

const TABLES = "chordonomicon";

const TABLE_EXTENSION = ".json";

const TABLE_NAME = /^(?<name>[a-z0-9-]+)\.json$/iu;

const attempt = <Value>(run: () => Promise<Value>): Effect.Effect<Value, CommandFailed> =>
  Effect.tryPromise({
    try: run,
    catch: (cause) => CommandFailed.make({ message: String(cause) }),
  });

const root = attempt(() => navigator.storage.getDirectory());

const tables = root.pipe(
  Effect.flatMap((directory) =>
    attempt(() => directory.getDirectoryHandle(TABLES, { create: true })),
  ),
);

const readText = Effect.fnUntraced(function* readText(handle: FileSystemFileHandle) {
  const file = yield* attempt(() => handle.getFile());
  return yield* attempt(() => file.text());
});

const writeText = Effect.fnUntraced(function* writeText(
  directory: FileSystemDirectoryHandle,
  name: string,
  text: string,
) {
  const handle = yield* attempt(() => directory.getFileHandle(name, { create: true }));
  const writable = yield* attempt(() => handle.createWritable());
  yield* attempt(() => writable.write(text));
  yield* attempt(() => writable.close());
});

const fileNamesIn = (
  directory: FileSystemDirectoryHandle,
): Effect.Effect<readonly string[], CommandFailed> =>
  attempt(() => Array.fromAsync(directory.keys()));

const fileIn = Effect.fnUntraced(function* fileIn(
  directory: FileSystemDirectoryHandle,
  name: string,
) {
  const names = yield* fileNamesIn(directory);
  if (!Arr.contains(names, name)) {
    return Option.none<FileSystemFileHandle>();
  }
  const handle = yield* attempt(() => directory.getFileHandle(name));
  return Option.some(handle);
});

/** @internal */
export const fetchLibraryText: Effect.Effect<Option.Option<string>, CommandFailed> = Effect.gen(
  function* fetchLibraryText() {
    const directory = yield* root;
    const handle = yield* fileIn(directory, LIBRARY);
    return yield* Option.match(handle, {
      onNone: () => Effect.succeedNone,
      onSome: (found) => Effect.asSome(readText(found)),
    });
  },
);

/** @internal */
export const saveLibraryText = (json: string): Effect.Effect<void, CommandFailed> =>
  root.pipe(Effect.flatMap((directory) => writeText(directory, LIBRARY, json)));

const tableNameOf = (file: string): Option.Option<string> =>
  pipe(
    Option.fromNullishOr(TABLE_NAME.exec(file)),
    Option.flatMapNullishOr((found) => found.groups),
    Option.flatMapNullishOr((groups) => groups["name"]),
  );

/** @internal */
export const fetchBaselines: Effect.Effect<readonly string[], CommandFailed> = tables.pipe(
  Effect.flatMap(fileNamesIn),
  Effect.map((files) => pipe(files, Arr.map(tableNameOf), Arr.getSomes)),
  Effect.map((names) => Arr.sort(names, Str.Order)),
);

/** @internal */
export const fetchBaselineText = (name: string): Effect.Effect<string, CommandFailed> =>
  Option.match(tableNameOf(`${name}${TABLE_EXTENSION}`), {
    onNone: () => Effect.fail(CommandFailed.make({ message: `${name} is not a baseline name` })),
    onSome: (table) =>
      tables.pipe(
        Effect.flatMap((directory) =>
          attempt(() => directory.getFileHandle(`${table}${TABLE_EXTENSION}`)),
        ),
        Effect.flatMap(readText),
      ),
  });

const copyTable = Effect.fnUntraced(function* copyTable(
  target: FileSystemDirectoryHandle,
  file: File,
) {
  const text = yield* attempt(() => file.text());
  yield* writeText(target, file.name, text);
});

const isTable = (file: File): boolean => Option.isSome(tableNameOf(file.name));

/** @internal */
export const importBaselines = Effect.fnUntraced(function* importBaselines(files: readonly File[]) {
  const chosen = pipe(files, Arr.filter(isTable));
  const directory = yield* tables;
  yield* Effect.forEach(chosen, (file) => copyTable(directory, file), {
    concurrency: 1,
    discard: true,
  });
  return Arr.length(chosen);
});

/** @internal */
export const savePresetText = ({
  name,
  json,
}: Readonly<{ name: string; json: string }>): Effect.Effect<boolean, CommandFailed> =>
  Effect.sync(() => {
    const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${name}${TABLE_EXTENSION}`;
    link.click();
    URL.revokeObjectURL(url);
    return true;
  });
