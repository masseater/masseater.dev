import { Array as Arr, Option, Order, String as Str, pipe } from "effect";

import { PENDING, isBroken, isPending } from "#/land-queued-pulls/model/pull-request.ts";
import type { Check, PullRequest } from "#/land-queued-pulls/model/pull-request.ts";

/** @hime5 repositories.pull-rules.pending-first-then-latest */
const pendingFirstThenLatest: readonly [Order.Order<Check>, Order.Order<Check>] = [
  Order.mapInput(Order.flip(Order.Boolean), isPending),
  Order.mapInput(Order.flip(Order.String), (check: Check) => check.at),
];

/** @hime5 repositories.pull-rules.newest */
const NEWEST = 1;

/** @hime5 repositories.pull-rules.completed */
const COMPLETED = "completed";

/** @hime5 repositories.pull-rules.job */
export type Job = Readonly<{
  name: string;
  status: string;
  conclusion?: string | null | undefined;
  started_at?: string | null | undefined;
  completed_at?: string | null | undefined;
}>;

export const checkOf = (job: Job): Check => {
  if (job.status !== COMPLETED) {
    return { name: job.name, result: PENDING, at: job.started_at ?? "" };
  }
  return {
    name: job.name,
    result: Str.toUpperCase(job.conclusion ?? ""),
    at: job.completed_at ?? job.started_at ?? "",
  };
};

/** @hime5 repositories.pull-rules.latest */
export type Latest = Readonly<{ entries: readonly Check[]; required: ReadonlySet<string> }>;

export const latestChecks = ({ entries, required }: Latest): readonly Check[] =>
  pipe(
    entries,
    Arr.map((entry) => entry.name),
    Arr.dedupe,
    Arr.filter((name) => required.has(name)),
    Arr.flatMap((name) =>
      pipe(
        entries,
        Arr.filter((entry) => entry.name === name),
        Arr.sortBy(...pendingFirstThenLatest),
        Arr.take(NEWEST),
      ),
    ),
  );

/** @hime5 repositories.pull-rules.judged */
export type Judged = Readonly<{ pull: PullRequest; defaultBranch: string }>;

const conflict = (pull: PullRequest): string =>
  `it conflicts with \`${pull.base}\`. GitHub runs no checks on a conflicting pull request, so it cannot move until the conflict is resolved`;

const failure = (pull: PullRequest): Option.Option<string> =>
  pipe(
    pull.checks,
    Arr.filter(isBroken),
    Arr.map((check) => `\`${check.name}\``),
    Arr.match({
      onEmpty: () => Option.none<string>(),
      onNonEmpty: (names) => Option.some(`a required check failed: ${Arr.join(names, ", ")}`),
    }),
  );

export const problemOf = ({ pull, defaultBranch }: Judged): Option.Option<string> => {
  if (pull.draft) {
    return Option.none();
  }
  if (pull.state === "DIRTY") {
    return Option.some(conflict(pull));
  }
  return pipe(
    failure(pull),
    Option.filter(() => pull.base === defaultBranch),
  );
};

export const hasUnwantedAutoMerge = (pull: PullRequest): boolean => pull.autoMerge && !pull.bot;

/** @hime5 repositories.pull-rules.changed-file */
export type ChangedFile = Readonly<{ filename: string; patch: string }>;

/** @hime5 repositories.pull-rules.shared */
export type Shared = Readonly<{
  defaultChanges: readonly ChangedFile[];
  pullFiles: readonly string[];
}>;

/** @hime5 repositories.pull-rules.manifest */
const MANIFEST = "package.json";

/** @hime5 repositories.pull-rules.version-key */
const VERSION_KEY = '"version"';

const isManifest = (filename: string): boolean =>
  filename === MANIFEST || Str.endsWith(`/${MANIFEST}`)(filename);

const directoryOf = (filename: string): string =>
  Str.takeLeft(filename.length - MANIFEST.length)(filename);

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
