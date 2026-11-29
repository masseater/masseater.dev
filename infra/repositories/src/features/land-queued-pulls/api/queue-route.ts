import type { Schema } from "effect";
import { Array as Arr, Clock, Effect, Option, String as Str, pipe } from "effect";

import type { Claims, GitHubGrant } from "#/entities/credential/index.ts";
import {
  Rejected,
  postRoute,
  repositoryName,
  verify,
  workflowFile,
} from "#/entities/credential/index.ts";
import { appendLanded } from "#/entities/landed-pull/index.ts";
import type { AppStoreEnv } from "#/shared/api/index.ts";

import { landRepository } from "./land-repository.ts";
import { QUEUE_GRANT, sweepQueues } from "./queue-sweep.ts";
import type { Swept } from "./queue-sweep.ts";

const PATH = "/queue/wake";
const QUEUE_WORKFLOW = "update-branches.yml";
const BRANCH_PREFIX = "refs/heads/";

export type QueueEnv = AppStoreEnv;

export type Minter = Readonly<{
  mint: (grant: GitHubGrant) => Promise<Option.Option<string>>;
  ownsSource: (repository: string) => Promise<boolean>;
}>;

export type QueueRoute = Readonly<{ request: Request; env: QueueEnv; minter: Minter }>;

export type Wake = Readonly<{ claims: typeof Claims.Type; env: QueueEnv; minter: Minter }>;

export type Sweep = Readonly<{ env: QueueEnv; minter: Minter }>;

const authorized = ({
  request,
  minter,
}: Pick<QueueRoute, "request" | "minter">): Effect.Effect<
  typeof Claims.Type,
  Rejected | Schema.SchemaError
> =>
  Effect.gen(function* checkWorkflow() {
    const claims = yield* verify(request);
    const source = yield* Effect.promise(() => minter.ownsSource(repositoryName(claims)));
    const named = Option.exists(workflowFile(claims), (file) => file === QUEUE_WORKFLOW);
    if (named && source) {
      return claims;
    }
    return yield* Rejected.make({ reason: `no queue grant for ${claims.workflow_ref}` });
  });

const record = ({
  env,
  swept,
}: Readonly<{ env: QueueEnv; swept: readonly Swept[] }>): Effect.Effect<void> =>
  Effect.forEach(
    swept,
    ({ repositoryId, outcome }) =>
      Clock.currentTimeMillis.pipe(
        Effect.flatMap((at) =>
          appendLanded({
            env,
            repositoryId,
            landed: pipe(
              outcome.landed,
              Arr.map(({ pull, sha }) => ({ number: pull.number, title: pull.title, sha, at })),
            ),
          }),
        ),
      ),
    { concurrency: 1, discard: true },
  );

const summary = (swept: readonly Swept[]): Response =>
  Response.json({
    landed: pipe(
      swept,
      Arr.flatMap(({ outcome }) => outcome.landed),
      Arr.map(({ pull }) => pull.number),
    ),
  });

const wake = ({ claims, env, minter }: Wake): Effect.Effect<Response> =>
  Effect.gen(function* wakeQueue() {
    const repo = repositoryName(claims);
    const token = yield* Effect.promise(() =>
      minter.mint({ ...QUEUE_GRANT, repositories: [repo] }),
    );
    const swept = yield* Option.match(token, {
      onNone: () => Effect.succeed<readonly Swept[]>([]),
      onSome: (value) =>
        landRepository({
          env,
          token: value,
          target: {
            id: claims.repository_id,
            repo,
            defaultBranch: Str.replace(BRANCH_PREFIX, "")(claims.ref),
          },
        }).pipe(
          Effect.map((outcome): readonly Swept[] => [
            { repositoryId: claims.repository_id, outcome },
          ]),
        ),
    });
    yield* record({ env, swept });
    return summary(swept);
  });

export const sweepAll = ({ env, minter }: Sweep): Effect.Effect<void> =>
  Effect.gen(function* sweepInstallation() {
    const token = yield* Effect.promise(() => minter.mint(QUEUE_GRANT));
    const swept = yield* Option.match(token, {
      onNone: () => Effect.succeed<readonly Swept[]>([]),
      onSome: (value) => sweepQueues({ token: value, env }),
    });
    yield* record({ env, swept });
  });

export const queueRoute = ({
  request,
  env,
  minter,
}: QueueRoute): Option.Option<Effect.Effect<Response>> =>
  postRoute({
    request,
    path: PATH,
    name: "queue",
    handle: () =>
      authorized({ request, minter }).pipe(
        Effect.flatMap((claims) => wake({ claims, env, minter })),
      ),
  });
