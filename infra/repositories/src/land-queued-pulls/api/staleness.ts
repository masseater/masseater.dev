import { PACKAGE_JSON_FILE } from "@r_masseater/glossary";
import { Array as Arr, Effect, Option, String as Str, pipe } from "effect";

import { OWNER } from "#/credential/index.ts";

import type { GitHubRequestFailed, PullRequest, ChangedFile } from "./queue/index.ts";
import { sharedVersions } from "./queue/index.ts";
import { PAGE_SIZE, github } from "./scope.ts";
import type { Scope } from "./scope.ts";

/** @hime5 repositories.staleness.compare-file-limit */
const COMPARE_FILE_LIMIT = 300;

/** @hime5 repositories.staleness.results-per-page */
const RESULTS_PER_PAGE = 1;

/** @hime5 repositories.staleness.stale */
export type Stale = Readonly<{ scope: Scope; pull: PullRequest }>;

/** @hime5 repositories.staleness.against */
export type Against = Stale & Readonly<{ against: string }>;

const defaultChangesOf = ({
  scope,
  pull,
  against,
}: Against): Effect.Effect<readonly ChangedFile[], GitHubRequestFailed> =>
  github(() =>
    scope.client.rest.repos.compareCommitsWithBasehead({
      owner: OWNER,
      repo: scope.repo,
      basehead: `${pull.head}...${against}`,
      per_page: RESULTS_PER_PAGE,
    }),
  ).pipe(
    Effect.map(({ data }) =>
      pipe(
        data.files ?? [],
        Arr.map((file) => ({ filename: file.filename, patch: file.patch ?? "" })),
      ),
    ),
  );

const pullFilesOf = ({
  scope,
  pull,
}: Stale): Effect.Effect<readonly string[], GitHubRequestFailed> =>
  github(() =>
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
  against: string,
  changes: readonly ChangedFile[],
  pullFiles: readonly string[],
): Option.Option<string> =>
  pipe(
    sharedVersions({ defaultChanges: changes, pullFiles }),
    Arr.match({
      onEmpty: () => Option.none<string>(),
      onNonEmpty: (shared) =>
        Option.some(
          `\`${against}\` changed the version of ${places(shared)}, which this pull request also changes`,
        ),
    }),
  );

const manifestsOf = (changes: readonly ChangedFile[]): readonly ChangedFile[] =>
  pipe(
    changes,
    Arr.filter((file) => Str.endsWith(PACKAGE_JSON_FILE)(file.filename)),
  );

const compared = (input: Against): Effect.Effect<Option.Option<string>, GitHubRequestFailed> =>
  defaultChangesOf(input).pipe(
    Effect.flatMap((changes) => {
      if (changes.length >= COMPARE_FILE_LIMIT) {
        return Effect.succeedSome(
          `\`${input.against}\` changed ${String(COMPARE_FILE_LIMIT)} files or more since this branch left it`,
        );
      }
      const manifests = manifestsOf(changes);
      if (!Arr.isReadonlyArrayNonEmpty(manifests)) {
        return Effect.succeedNone;
      }
      return pullFilesOf(input).pipe(
        Effect.map((pullFiles) => reasonOf(input.against, manifests, pullFiles)),
      );
    }),
  );

export const stalenessAgainst = (input: Against): Effect.Effect<Option.Option<string>> =>
  compared(input).pipe(
    Effect.catchCause((cause) =>
      Effect.logWarning("queue.compare_failed", cause).pipe(
        Effect.annotateLogs({ repo: input.scope.repo, pull: input.pull.number }),
        Effect.as(Option.none<string>()),
      ),
    ),
  );

export const staleness = (input: Stale): Effect.Effect<Option.Option<string>> =>
  stalenessAgainst({ ...input, against: input.scope.defaultBranch });
