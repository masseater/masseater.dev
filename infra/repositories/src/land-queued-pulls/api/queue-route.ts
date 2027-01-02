import { Array as Arr, Effect, Option, String as Str, pipe } from "effect";

import type { AppStoreEnv } from "#/api/index.ts";
import type { Claims, GitHubGrant, VerifyError } from "#/credential/index.ts";
import { Rejected, postRoute, repositoryName, verify, workflowFile } from "#/credential/index.ts";

import { landRepository } from "./land-repository.ts";
import { QUEUE_GRANT, sweepQueues } from "./queue-sweep.ts";
import type { Swept } from "./queue-sweep.ts";

/** @hime5 repositories.queue-route.path */
const PATH = "/queue/wake";

/** @hime5 repositories.queue-route.queue-workflow */
const QUEUE_WORKFLOW = "update-branches.yml";

/** @hime5 repositories.queue-route.branch-prefix */
const BRANCH_PREFIX = "refs/heads/";

/** @hime5 repositories.queue-route.minter */
export type Minter = Readonly<{
  mint: (grant: GitHubGrant) => Effect.Effect<Option.Option<string>>;
  ownsSource: (repository: string) => Effect.Effect<boolean>;
}>;

/** @hime5 repositories.queue-route.queue-route */
export type QueueRoute = Readonly<{ request: Request; env: AppStoreEnv; minter: Minter }>;

/** @hime5 repositories.queue-route.wake */
export type Wake = Readonly<{ claims: typeof Claims.Type; env: AppStoreEnv; minter: Minter }>;

/** @hime5 repositories.queue-route.sweep */
export type Sweep = Readonly<{ env: AppStoreEnv; minter: Minter }>;

const authorized = Effect.fn(function* authorized({
  request,
  env,
  minter,
}: QueueRoute): Effect.fn.Return<typeof Claims.Type, VerifyError> {
  const claims = yield* verify({ request, env });
  const source = yield* minter.ownsSource(repositoryName(claims));
  const named = Option.exists(workflowFile(claims), (file) => file === QUEUE_WORKFLOW);
  if (named && source) {
    return claims;
  }
  return yield* Rejected.make({ reason: `no queue grant for ${claims.workflow_ref}` });
});

const summary = (swept: readonly Swept[]): Response =>
  Response.json({
    landed: pipe(
      swept,
      Arr.flatMap(({ outcome }) => outcome.landed),
      Arr.map(({ pull }) => pull.number),
    ),
  });

const wake = Effect.fn(function* wake({ claims, env, minter }: Wake): Effect.fn.Return<Response> {
  const repo = repositoryName(claims);
  const token = yield* minter.mint({ ...QUEUE_GRANT, repositories: [repo] });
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
  return summary(swept);
});

export const sweepAll = Effect.fn(function* sweepAll({
  env,
  minter,
}: Sweep): Effect.fn.Return<void> {
  const token = yield* minter.mint(QUEUE_GRANT);
  yield* Option.match(token, {
    onNone: () => Effect.void,
    onSome: (value) => Effect.asVoid(sweepQueues({ token: value, env })),
  });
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
      authorized({ request, env, minter }).pipe(
        Effect.flatMap((claims) => wake({ claims, env, minter })),
      ),
  });
