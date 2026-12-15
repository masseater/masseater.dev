import { SongSchema, readSong } from "@r_masseater/fumx";
import type { SongSource, SourceIssue } from "@r_masseater/fumx";
import { Array as Arr, Effect, Option, Schema, String as Str, pipe } from "effect";
import type { Plugin } from "vite-plus";

/** @hime5 ai-produced.song-json.query */
const QUERY = "?song-json";

/** @hime5 ai-produced.song-json.prefix */
const PREFIX = "\0song-json:";

/** @hime5 ai-produced.song-json.suffix */
const SUFFIX = ".song";

/** @hime5 ai-produced.song-json.asset-name */
const ASSET_NAME = "song.json";

/** @hime5 ai-produced.song-json.server-module */
const SERVER_MODULE = 'export default "";\n';

const taggedError = Schema.TaggedError;

class SongUnreadable extends taggedError<SongUnreadable, { readonly brand: unique symbol }>()(
  "SongUnreadable",
  { message: Schema.String },
) {}

const encodeSong = Schema.encodeEffect(Schema.fromJsonString(SongSchema));

const encodeText = Schema.encodeEffect(Schema.fromJsonString(Schema.String));

/** @hime5 ai-produced.song-json.resolve */
type Resolve = (source: string) => Promise<Readonly<{ id: string }> | null>;

/** @hime5 ai-produced.song-json.read */
type Read = (path: string) => Promise<string>;

/** @hime5 ai-produced.song-json.emit */
type Emit = (json: string) => string;

const issueLine = ({ path, line, column, message }: SourceIssue): string =>
  `${path}:${String(line)}:${String(column)} ${message}`;

const songOf = (source: SongSource): Effect.Effect<string, SongUnreadable | Schema.SchemaError> => {
  if (source.status === "invalid") {
    const message = pipe(source.issues, Arr.map(issueLine), Arr.join("\n"));
    return Effect.fail(SongUnreadable.make({ message }));
  }
  return encodeSong(source.song);
};

const songJsonOf = (
  read: Read,
  path: string,
): Effect.Effect<string, SongUnreadable | Schema.SchemaError> =>
  readSong({
    path,
    read: (file) =>
      Effect.tryPromise({
        try: () => read(file),
        catch: () => SongUnreadable.make({ message: file }),
      }),
  }).pipe(Effect.flatMap(songOf));

const blobModule = (json: string): Effect.Effect<string, Schema.SchemaError> =>
  Effect.map(
    encodeText(json),
    (text) =>
      `export default URL.createObjectURL(new Blob([${text}], { type: "application/json" }));\n`,
  );

const assetModule =
  (emit: Emit) =>
  (json: string): Effect.Effect<string> =>
    Effect.succeed(`export default import.meta.ROLLUP_FILE_URL_${emit(json)};\n`);

const moduleFor = (
  serving: boolean,
  emit: Emit,
): ((json: string) => Effect.Effect<string, Schema.SchemaError>) => {
  if (serving) {
    return blobModule;
  }
  return assetModule(emit);
};

const resolveSong = (resolve: Resolve, source: string): Promise<string | undefined> =>
  Effect.runPromise(
    Effect.promise(() => resolve(Str.replace(QUERY, "")(source))).pipe(
      Effect.map((resolved) =>
        pipe(
          Option.fromNullishOr(resolved),
          Option.map(({ id }) => `${PREFIX}${id}${SUFFIX}`),
          Option.getOrUndefined,
        ),
      ),
    ),
  );

const loadSong = (
  read: Read,
  path: string,
  module: (json: string) => Effect.Effect<string, Schema.SchemaError>,
): Promise<string> => Effect.runPromise(songJsonOf(read, path).pipe(Effect.flatMap(module)));

/** @stability experimental */
export const songJson = (): Plugin => {
  const serving = { value: false };
  return {
    name: "ai-produced:song-json",
    enforce: "pre",
    configResolved: (config): void => {
      serving.value = config.command === "serve";
    },
    resolveId(source, importer): Promise<string | undefined> | undefined {
      return pipe(
        Option.liftPredicate(source, Str.endsWith(QUERY)),
        Option.map((found) =>
          resolveSong((file) => this.resolve(file, importer, { skipSelf: true }), found),
        ),
        Option.getOrUndefined,
      );
    },
    load(id): Promise<string> | string | undefined {
      const { fs } = this;
      const server = this.environment.config.consumer === "server";
      const emit: Emit = (json) => this.emitFile({ type: "asset", name: ASSET_NAME, source: json });
      return pipe(
        Option.liftPredicate(id, Str.startsWith(PREFIX)),
        Option.map((resolved) => pipe(resolved, Str.slice(PREFIX.length, -SUFFIX.length))),
        Option.map((path): Promise<string> | string => {
          if (server) {
            return SERVER_MODULE;
          }
          this.addWatchFile(path);
          return loadSong(
            (file) => fs.readFile(file, { encoding: "utf8" }),
            path,
            moduleFor(serving.value, emit),
          );
        }),
        Option.getOrUndefined,
      );
    },
  };
};
