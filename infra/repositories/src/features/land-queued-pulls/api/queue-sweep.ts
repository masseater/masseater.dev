import { Octokit } from "@octokit/rest";
import { Array as Arr, Effect, Option, pipe } from "effect";

import { OWNER } from "#/entities/credential/index.ts";
import type { GitHubRequestFailed } from "#/features/land-queued-pulls/model/gateway.ts";
import { land } from "#/features/land-queued-pulls/model/land.ts";
import type { Outcome } from "#/features/land-queued-pulls/model/progress.ts";
import { GITHUB_APP_NAME } from "#/shared/config/index.ts";

import { requiredChecks, redVerify } from "./default-branch.ts";
import { gatewayFor } from "./gateway.ts";
import { PAGE_SIZE, github } from "./scope.ts";
import type { Scope, Target } from "./scope.ts";

const QUEUE_WORKFLOW = ".github/workflows/update-branches.yml";
const SINGLE = 1;
const BUSY_AT_ONCE = 4;

export type Swept = Readonly<{ repositoryId: string; outcome: Outcome }>;

export type Landing = Readonly<{ token: string; target: Target }>;

export type Sweeping = Readonly<{ token: string }>;

export const QUEUE_GRANT = {
  permissions: {
    actions: "read",
    contents: "write",
    pull_requests: "write",
    workflows: "write",
    metadata: "read",
  },
} as const;

const clientOf = (token: string): Octokit =>
  new Octokit({ auth: token, userAgent: GITHUB_APP_NAME });

const NOTHING: Outcome = { landed: [], waitUntil: Option.none() };

const landIn = (scope: Scope): Effect.Effect<Outcome, GitHubRequestFailed> =>
  Effect.gen(function* landTarget() {
    const required = yield* requiredChecks(scope);
    const red = yield* redVerify(scope);
    yield* Effect.when(
      Effect.logWarning("queue.main_red").pipe(Effect.annotateLogs({ repo: scope.repo })),
      Effect.succeed(Option.isSome(red)),
    );
    return yield* land({
      gateway: gatewayFor({ scope, required }),
      context: { defaultBranch: scope.defaultBranch, redMain: Option.isSome(red), required },
    });
  });

export const landRepository = ({ token, target }: Landing): Effect.Effect<Outcome> =>
  landIn({ client: clientOf(token), repo: target.repo, defaultBranch: target.defaultBranch }).pipe(
    Effect.withSpan("queue.land", { attributes: { repo: target.repo } }),
    Effect.catchCause((cause) =>
      Effect.logError("queue.land_failed", cause).pipe(Effect.as(NOTHING)),
    ),
  );

const hasOpenPulls = (client: Octokit, repo: string): Effect.Effect<boolean> =>
  github(() =>
    client.rest.pulls.list({ owner: OWNER, repo, state: "open", per_page: SINGLE }),
  ).pipe(
    Effect.map(({ data }) => Arr.isReadonlyArrayNonEmpty(data)),
    Effect.orElseSucceed(() => false),
  );

const hasQueue = (client: Octokit, repo: string): Effect.Effect<boolean> =>
  github(() => client.rest.repos.getContent({ owner: OWNER, repo, path: QUEUE_WORKFLOW })).pipe(
    Effect.as(true),
    Effect.orElseSucceed(() => false),
  );

const installed = (client: Octokit): Effect.Effect<readonly Target[], GitHubRequestFailed> =>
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
        })),
      ),
    ),
  );

const queued = (client: Octokit): Effect.Effect<readonly Target[], GitHubRequestFailed> =>
  Effect.gen(function* queuedTargets() {
    const targets = yield* installed(client);
    const busy = yield* Effect.filter(targets, (target) => hasOpenPulls(client, target.repo), {
      concurrency: BUSY_AT_ONCE,
    });
    return yield* Effect.filter(busy, (target) => hasQueue(client, target.repo), {
      concurrency: BUSY_AT_ONCE,
    });
  });

export const sweepQueues = ({ token }: Sweeping): Effect.Effect<readonly Swept[]> =>
  queued(clientOf(token)).pipe(
    Effect.flatMap((targets) =>
      Effect.forEach(
        targets,
        (target) =>
          landRepository({ token, target }).pipe(
            Effect.map((outcome): Swept => ({ repositoryId: target.id, outcome })),
          ),
        { concurrency: 1 },
      ),
    ),
    Effect.catchCause((cause) =>
      Effect.logError("queue.sweep_failed", cause).pipe(Effect.as<readonly Swept[]>([])),
    ),
  );
