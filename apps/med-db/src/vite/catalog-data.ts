import { layer as nodeServices } from "@effect/platform-node/NodeServices";
import {
  Array as Arr,
  Effect,
  FileSystem,
  Option,
  Order,
  Path,
  Record as Rec,
  Schema,
  String as Str,
  pipe,
} from "effect";
import type { PlatformError } from "effect";
import type { Plugin } from "vite-plus";

import { summariesOf } from "#/catalog-views/index.ts";
import { PersonFile, SongFile, VideoFile, catalogOf, catalogProblems } from "#/catalog/index.ts";
import type { CatalogFiles } from "#/catalog/index.ts";

const taggedError = Schema.TaggedError;

class CatalogDataError extends taggedError<CatalogDataError, { readonly brand: unique symbol }>()(
  "CatalogDataError",
  { message: Schema.String },
  { identifier: "CatalogDataError" },
) {}

/** @hime5 med-db.catalog-data.prefix */
const PREFIX = "virtual:med-db/";

/** @hime5 med-db.catalog-data.resolved */
const RESOLVED = "\0virtual:med-db/";

/** @hime5 med-db.catalog-data.json-extension */
const JSON_EXTENSION = ".json";

/** @hime5 med-db.catalog-data.start */
const START = 0;

/** @hime5 med-db.catalog-data.min-id */
const MIN_ID = 1;

/** @hime5 med-db.catalog-data.read-at-once */
const READ_AT_ONCE = 64;

/** @hime5 med-db.catalog-data.shown-problems */
const SHOWN_PROBLEMS = 20;

/** @hime5 med-db.catalog-data.server-only */
const SERVER_ONLY = ["catalog", "pages"];

/** @hime5 med-db.catalog-data.list-pages */
const LIST_PAGES = ["/videos", "/songs", "/people", "/search"];

type Decode<Row> = (text: string) => Effect.Effect<Row, Schema.SchemaError>;

/** @hime5 med-db.catalog-data.files */
type Files = FileSystem.FileSystem | Path.Path;

/** @hime5 med-db.catalog-data.listed */
type Listed = Readonly<{ name: string; id: number }>;

const encodeJson = Schema.encodeEffect(Schema.fromJsonString(Schema.Unknown));

const isCanonicalId = (stem: string, id: number): boolean =>
  Number.isSafeInteger(id) && id >= MIN_ID && String(id) === stem;

const listedOf = (name: string): readonly Listed[] =>
  pipe(
    Option.liftPredicate(name, Str.endsWith(JSON_EXTENSION)),
    Option.map((file) => Str.slice(START, file.length - JSON_EXTENSION.length)(file)),
    Option.map((stem) => ({ stem, id: Number(stem) })),
    Option.filter(({ stem, id }) => isCanonicalId(stem, id)),
    Option.map(({ id }): Listed => ({ name, id })),
    Option.toArray,
  );

const byId = Order.mapInput(Order.Number, ({ id }: Readonly<{ id: number }>) => id);

const readFile =
  <Row extends object>(directory: string, decode: Decode<Row>) =>
  ({ name, id }: Listed): Effect.Effect<Row & Readonly<{ id: number }>, CatalogDataError, Files> =>
    Effect.gen(function* read() {
      const fs = yield* FileSystem.FileSystem;
      const path = yield* Path.Path;
      const file = path.join(directory, name);
      return yield* fs.readFileString(file).pipe(
        Effect.flatMap(decode),
        Effect.mapBoth({
          onFailure: (cause) => CatalogDataError.make({ message: `${file}: ${cause.message}` }),
          onSuccess: (body) => ({ ...body, id }),
        }),
      );
    });

const filesIn = <Row extends object>(
  directory: string,
  decode: Decode<Row>,
): Effect.Effect<
  readonly (Row & Readonly<{ id: number }>)[],
  CatalogDataError | PlatformError.PlatformError,
  Files
> =>
  Effect.gen(function* files() {
    const fs = yield* FileSystem.FileSystem;
    const names = yield* fs.readDirectory(directory);
    const listed = pipe(names, Arr.flatMap(listedOf));
    const rows = yield* Effect.forEach(listed, readFile(directory, decode), {
      concurrency: READ_AT_ONCE,
    });
    return Arr.sort(rows, byId);
  });

const checked = (files: CatalogFiles): Effect.Effect<CatalogFiles, CatalogDataError> => {
  const problems = catalogProblems(files);
  if (Arr.isReadonlyArrayNonEmpty(problems)) {
    const shown = pipe(Arr.take(problems, SHOWN_PROBLEMS), Arr.join("\n"));
    return Effect.fail(
      CatalogDataError.make({
        message: `med-db data has ${problems.length.toString()} problems:\n${shown}`,
      }),
    );
  }
  return Effect.succeed(files);
};

const decodeVideo = Schema.decodeUnknownEffect(Schema.fromJsonString(VideoFile));

const decodeSong = Schema.decodeUnknownEffect(Schema.fromJsonString(SongFile));

const decodePerson = Schema.decodeUnknownEffect(Schema.fromJsonString(PersonFile));

const readCatalog = (
  data: string,
): Effect.Effect<CatalogFiles, CatalogDataError | PlatformError.PlatformError, Files> =>
  Effect.gen(function* read() {
    const path = yield* Path.Path;
    const files = yield* Effect.all(
      {
        videos: filesIn(path.join(data, "videos"), decodeVideo),
        songs: filesIn(path.join(data, "songs"), decodeSong),
        people: filesIn(path.join(data, "people"), decodePerson),
      },
      { concurrency: "unbounded" },
    );
    return yield* checked(files);
  }).pipe(Effect.withSpan("med-db.catalog.read"));

const moduleOf = (value: unknown): Effect.Effect<string, Schema.SchemaError> =>
  encodeJson(value).pipe(
    Effect.flatMap(encodeJson),
    Effect.map((source) => `export const data = JSON.parse(${source});`),
  );

const idsOf = (rows: readonly Readonly<{ id: number }>[], route: string): readonly string[] =>
  pipe(
    rows,
    Arr.map(({ id }) => `${route}/${id.toString()}`),
  );

const pagesOf = (files: CatalogFiles): readonly string[] => [
  ...LIST_PAGES,
  ...idsOf(files.videos, "/videos"),
  ...idsOf(files.songs, "/songs"),
  ...idsOf(files.people, "/people"),
];

const contentOf = (name: string, files: CatalogFiles): Effect.Effect<unknown, CatalogDataError> => {
  const lists = summariesOf(catalogOf(files));
  const contents: Readonly<Record<string, () => unknown>> = {
    catalog: () => files,
    pages: () => pagesOf(files),
    videos: () => lists.videos,
    songs: () => lists.songs,
    people: () => lists.people,
  };
  return pipe(
    Rec.get(contents, name),
    Option.map((content) => content()),
    Effect.fromOption,
    Effect.mapError(() => CatalogDataError.make({ message: `med-db has no module ${name}.` })),
  );
};

const nameOf = (id: string): Option.Option<string> =>
  pipe(Option.liftPredicate(id, Str.startsWith(RESOLVED)), Option.map(Str.replace(RESOLVED, "")));

const sourceOf = (
  catalog: Promise<CatalogFiles>,
  name: string,
  environment: string,
): Promise<string> => {
  if (environment === "client" && Arr.contains(SERVER_ONLY, name)) {
    return Effect.runPromise(moduleOf([]));
  }
  return Effect.runPromise(
    Effect.promise(() => catalog).pipe(
      Effect.flatMap((files) => contentOf(name, files)),
      Effect.flatMap(moduleOf),
    ),
  );
};

/** @stability experimental */
export const catalogData = (data: string): Plugin => {
  const loaded = new Map<string, Promise<CatalogFiles>>();
  const catalog = (): Promise<CatalogFiles> => {
    const found = Option.fromUndefinedOr(loaded.get(data));
    return Option.getOrElse(found, () => {
      const reading = Effect.runPromise(readCatalog(data).pipe(Effect.provide(nodeServices)));
      loaded.set(data, reading);
      return reading;
    });
  };
  return {
    name: "med-db-catalog",
    enforce: "pre",
    resolveId(source): string | null {
      return pipe(
        Option.liftPredicate(source, Str.startsWith(PREFIX)),
        Option.map((found) => `${RESOLVED}${Str.replace(PREFIX, "")(found)}`),
        Option.getOrNull,
      );
    },
    load(id): Promise<string> | null {
      const environment = this.environment.name;
      return pipe(
        nameOf(id),
        Option.map((name) => sourceOf(catalog(), name, environment)),
        Option.getOrNull,
      );
    },
  };
};
