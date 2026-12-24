import type { Octokit } from "@octokit/rest";
import { Array as Arr, Effect, pipe } from "effect";

import type { AppStoreEnv } from "#/api/index.ts";
import { OWNER } from "#/credential/index.ts";
import type { GitHubRequestFailed, Outcome } from "#/land-queued-pulls/model/index.ts";

import { landRepository } from "./land-repository.ts";
import { NOT_FOUND, PAGE_SIZE, clientOf, github } from "./scope.ts";
import type { Target } from "./scope.ts";

/** @hime5 repositories.queue-sweep.queue-workflow */
const QUEUE_WORKFLOW = ".github/workflows/update-branches.yml";

/** @hime5 repositories.queue-sweep.single */
const SINGLE = 1;

/** @hime5 repositories.queue-sweep.busy-at-once */
const BUSY_AT_ONCE = 4;

/** @hime5 repositories.queue-sweep.swept */
export type Swept = Readonly<{ repositoryId: string; outcome: Outcome }>;

/** @hime5 repositories.queue-sweep.sweeping */
export type Sweeping = Readonly<{ token: string; env: AppStoreEnv }>;

/** @hime5 repositories.queue-sweep.queue-grant */
export const QUEUE_GRANT = {
  permissions: {
    actions: "read",
    contents: "write",
    pull_requests: "write",
    workflows: "write",
    metadata: "read",
  },
} as const;

const orUnswept =
  (repo: string) =>
  (lookup: Effect.Effect<boolean, GitHubRequestFailed>): Effect.Effect<boolean> =>
    lookup.pipe(
      Effect.catchCause((cause) =>
        Effect.logWarning("queue.lookup_failed", cause).pipe(
          Effect.annotateLogs({ repo }),
          Effect.as(false),
        ),
      ),
    );

const hasOpenPulls = (client: Octokit, repo: string): Effect.Effect<boolean> =>
  github(() =>
    client.rest.pulls.list({ owner: OWNER, repo, state: "open", per_page: SINGLE }),
  ).pipe(
    Effect.map(({ data }) => Arr.isReadonlyArrayNonEmpty(data)),
    orUnswept(repo),
  );

const hasQueue = (client: Octokit, repo: string): Effect.Effect<boolean> =>
  github(() => client.rest.repos.getContent({ owner: OWNER, repo, path: QUEUE_WORKFLOW })).pipe(
    Effect.as(true),
    Effect.catchIf(
      (failure) => failure.status === NOT_FOUND,
      () => Effect.succeed(false),
    ),
    orUnswept(repo),
  );

/** @hime5 repositories.queue-sweep.listed */
type Listed = Target & Readonly<{ private: boolean }>;

const opted = (client: Octokit, target: Listed): Effect.Effect<boolean> => {
  if (target.private) {
    return Effect.succeed(true);
  }
  return hasQueue(client, target.repo);
};

const installed = (client: Octokit): Effect.Effect<readonly Listed[], GitHubRequestFailed> =>
  github(() =>
    client.paginate(client.rest.apps.listReposAccessibleToInstallation, { per_page: PAGE_SIZE }),
  ).pipe(
    Effect.map((repositories) =>
      pipe(
        repositories,
        Arr.filter(
          (repository) =>
            repository.owner.login === OWNER && !repository.archived && !repository.fork,
        ),
        Arr.map((repository) => ({
          id: String(repository.id),
          repo: repository.name,
          defaultBranch: repository.default_branch,
          private: repository.private,
        })),
      ),
    ),
  );

const queued = (client: Octokit): Effect.Effect<readonly Listed[], GitHubRequestFailed> =>
  Effect.gen(function* queuedTargets() {
    const targets = yield* installed(client);
    const busy = yield* Effect.filter(targets, (target) => hasOpenPulls(client, target.repo), {
      concurrency: BUSY_AT_ONCE,
    });
    return yield* Effect.filter(busy, (target) => opted(client, target), {
      concurrency: BUSY_AT_ONCE,
    });
  });

export const sweepQueues = ({ token, env }: Sweeping): Effect.Effect<readonly Swept[]> =>
  queued(clientOf(token)).pipe(
    Effect.flatMap((targets) =>
      Effect.forEach(
        targets,
        (target) =>
          landRepository({ token, target, env }).pipe(
            Effect.map((outcome): Swept => ({ repositoryId: target.id, outcome })),
          ),
        { concurrency: 1 },
      ),
    ),
    Effect.catchCause((cause) =>
      Effect.logError("queue.sweep_failed", cause).pipe(Effect.as<readonly Swept[]>([])),
    ),
  );
