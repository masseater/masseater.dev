import { PACKAGE_JSON_FILE } from "@r_masseater/glossary";
import { Array as Arr, String as Str, pipe } from "effect";

/** @hime5 repositories.pull-rules.changed-file */
export type ChangedFile = Readonly<{ filename: string; patch: string }>;

/** @hime5 repositories.pull-rules.shared */
export type Shared = Readonly<{
  defaultChanges: readonly ChangedFile[];
  pullFiles: readonly string[];
}>;

/** @hime5 repositories.pull-rules.version-key */
const VERSION_KEY = '"version"';

const isManifest = (filename: string): boolean =>
  filename === PACKAGE_JSON_FILE || Str.endsWith(`/${PACKAGE_JSON_FILE}`)(filename);

const directoryOf = (filename: string): string =>
  Str.takeLeft(filename.length - PACKAGE_JSON_FILE.length)(filename);

const isVersionChangeLine = (line: string): boolean => {
  if (!Str.startsWith("+")(line) && !Str.startsWith("-")(line)) {
    return false;
  }
  const rest = Str.trimStart(Str.slice("+".length)(line));
  return (
    Str.startsWith(VERSION_KEY)(rest) &&
    Str.startsWith(":")(Str.trimStart(Str.slice(VERSION_KEY.length)(rest)))
  );
};

const hasVersionChange = (patch: string): boolean =>
  pipe(patch, Str.split("\n"), Arr.some(isVersionChangeLine));

export const sharedVersions = ({ defaultChanges, pullFiles }: Shared): readonly string[] =>
  pipe(
    defaultChanges,
    Arr.filter((file) => isManifest(file.filename) && hasVersionChange(file.patch)),
    Arr.map((file) => directoryOf(file.filename)),
    Arr.filter((directory) =>
      pipe(
        pullFiles,
        Arr.some((file) => Str.startsWith(directory)(file)),
      ),
    ),
  );
