import {
  Array as Arr,
  Effect,
  FileSystem,
  Option,
  Path,
  Record as Rec,
  Schema,
  pipe,
} from "effect";
import { ChildProcess, ChildProcessSpawner } from "effect/process";

/** @hime5 npm-publish.missing-names.libs */
const LIBS = "../../libs";

/** @hime5 npm-publish.missing-names.registry */
export const REGISTRY = "https://registry.npmjs.org/";

/** @hime5 npm-publish.missing-names.success */
const SUCCESS = 0;

/** @hime5 npm-publish.missing-names.kept-fields */
const KEPT_FIELDS: readonly string[] = ["license", "repository", "homepage", "bugs"];

/** @hime5 npm-publish.missing-names.native */
const Native = Schema.Struct({ targets: Schema.Array(Schema.String) });

/** @hime5 npm-publish.missing-names.manifest */
const Manifest = Schema.Struct({
  name: Schema.String,
  private: Schema.optional(Schema.Boolean),
  native: Schema.optional(Native),
});

/** @hime5 npm-publish.missing-names.raw-manifest */
export const RawManifest = Schema.fromJsonString(Schema.Record(Schema.String, Schema.Unknown));

/** @hime5 npm-publish.missing-names.candidate */
export interface Candidate {
  readonly name: string;
  readonly fields: Readonly<Record<string, unknown>>;
}

const candidatesOf = Effect.fn("candidatesOf")(function* candidatesOf(text: string) {
  const manifest = yield* Schema.decodeEffect(Schema.fromJsonString(Manifest))(text);
  const raw = yield* Schema.decodeEffect(RawManifest)(text);
  if (manifest.private === true) {
    return [];
  }
  const fields = pipe(
    raw,
    Rec.filter((_value, key) => pipe(KEPT_FIELDS, Arr.contains(key))),
  );
  const targets = pipe(
    Option.fromUndefinedOr(manifest.native),
    Option.map(({ targets: declared }) => declared),
    Option.getOrElse((): readonly string[] => []),
  );
  return [
    { name: manifest.name, fields },
    ...pipe(
      targets,
      Arr.map((target): Candidate => ({ name: `${manifest.name}-${target}`, fields })),
    ),
  ];
});

const candidatesIn = Effect.fn("candidatesIn")(function* candidatesIn(directory: string) {
  const fileSystem = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const file = path.join(LIBS, directory, "package.json");
  if (!(yield* fileSystem.exists(file))) {
    return [];
  }
  const text = yield* fileSystem.readFileString(file);
  return yield* candidatesOf(text);
});

/** @internal */
export const isOnRegistry = Effect.fn("isOnRegistry")(function* isOnRegistry(spec: string) {
  const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
  const exitCode = yield* spawner.exitCode(
    ChildProcess.make("npm", ["view", spec, "version", "--registry", REGISTRY], {
      stdout: "ignore",
      stderr: "ignore",
    }),
  );
  return Number(exitCode) === SUCCESS;
});

/** @internal */
export const missingNames = Effect.fn("missingNames")(function* missingNames() {
  const fileSystem = yield* FileSystem.FileSystem;
  const directories = yield* fileSystem.readDirectory(LIBS);
  const candidates = yield* Effect.forEach(directories, candidatesIn, { concurrency: 1 });
  return yield* Effect.filter(Arr.flatten(candidates), ({ name }) =>
    Effect.map(isOnRegistry(name), (found) => !found),
  );
});
