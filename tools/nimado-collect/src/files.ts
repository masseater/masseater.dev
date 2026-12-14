import { Effect, FileSystem, Path, Schema } from "effect";

/** @hime5 nimado-collect.files.unfinished */
const UNFINISHED = ".tmp";

/** @internal */
export const writeJson = Effect.fn("file.write")(function* writeJsonFile<
  Value extends Schema.Codec<unknown, unknown>,
>({ codec, file, value }: Readonly<{ codec: Value; file: string; value: Value["Type"] }>) {
  const fileSystem = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const text = yield* Schema.encodeEffect(Schema.fromJsonString(codec))(value);
  yield* fileSystem.makeDirectory(path.dirname(file), { recursive: true });
  const unfinished = `${file}${UNFINISHED}`;
  yield* fileSystem.writeFileString(unfinished, text);
  yield* fileSystem.rename(unfinished, file);
});
