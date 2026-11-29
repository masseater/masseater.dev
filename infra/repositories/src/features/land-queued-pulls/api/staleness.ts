import { Array as Arr, Effect, Option, String as Str, pipe } from "effect";

import { OWNER } from "#/entities/credential/index.ts";
import type { PullRequest } from "#/features/land-queued-pulls/model/pull-request.ts";
import { sharedVersions } from "#/features/land-queued-pulls/model/pull-rules.ts";
import type { ChangedFile } from "#/features/land-queued-pulls/model/pull-rules.ts";

import { PAGE_SIZE } from "./scope.ts";
import type { Scope } from "./scope.ts";

const COMPARE_FILE_LIMIT = 300;
const SINGLE = 1;

export type Stale = Readonly<{ scope: Scope; pull: PullRequest }>;

const defaultChangesOf = ({ scope, pull }: Stale): Effect.Effect<readonly ChangedFile[]> =>
  Effect.promise(() =>
    scope.client.rest.repos.compareCommitsWithBasehead({
      owner: OWNER,
      repo: scope.repo,
      basehead: `${pull.head}...${scope.defaultBranch}`,
      per_page: SINGLE,
    }),
  ).pipe(
    Effect.map(({ data }) =>
      pipe(
        data.files ?? [],
        Arr.map((file) => ({ filename: file.filename, patch: file.patch ?? "" })),
      ),
    ),
  );

const pullFilesOf = ({ scope, pull }: Stale): Effect.Effect<readonly string[]> =>
  Effect.promise(() =>
    scope.client.paginate(scope.client.rest.pulls.listFiles, {
      owner: OWNER,
      repo: scope.repo,
      pull_number: pull.number,
      per_page: PAGE_SIZE,
    }),
  ).pipe(Effect.map(Arr.map(({ filename }) => filename)));

const places = (shared: Arr.NonEmptyReadonlyArray<string>): string =>
  pipe(
    shared,
    Arr.map((directory) => `\`/${directory}\``),
    Arr.join(", "),
  );

const reasonOf = (
  scope: Scope,
  changes: readonly ChangedFile[],
  pullFiles: readonly string[],
): Option.Option<string> =>
  pipe(
    sharedVersions({ defaultChanges: changes, pullFiles }),
    Arr.match({
      onEmpty: () => Option.none<string>(),
      onNonEmpty: (shared) =>
        Option.some(
          `\`${scope.defaultBranch}\` changed the version of ${places(shared)}, which this pull request also changes`,
        ),
    }),
  );

const manifestsOf = (changes: readonly ChangedFile[]): readonly ChangedFile[] =>
  pipe(
    changes,
    Arr.filter((file) => Str.endsWith("package.json")(file.filename)),
  );

const compared = (input: Stale): Effect.Effect<Option.Option<string>> =>
  defaultChangesOf(input).pipe(
    Effect.flatMap((changes) => {
      if (changes.length >= COMPARE_FILE_LIMIT) {
        return Effect.succeedSome(
          `\`${input.scope.defaultBranch}\` changed ${String(COMPARE_FILE_LIMIT)} files or more since this branch left it`,
        );
      }
      const manifests = manifestsOf(changes);
      if (!Arr.isReadonlyArrayNonEmpty(manifests)) {
        return Effect.succeedNone;
      }
      return pullFilesOf(input).pipe(
        Effect.map((pullFiles) => reasonOf(input.scope, manifests, pullFiles)),
      );
    }),
  );

export const staleness = (input: Stale): Effect.Effect<Option.Option<string>> =>
  compared(input).pipe(
    Effect.catchCause(() =>
      Effect.logWarning("queue.compare_failed").pipe(
        Effect.annotateLogs({ repo: input.scope.repo, pull: input.pull.number }),
        Effect.as(Option.none<string>()),
      ),
    ),
  );
