import { Array as Arr, Config, Console, Effect, Option, Schema, pipe } from "effect";

import { isProduction } from "#/deployment/deployment.ts";
import type { DeploymentRecord } from "#/deployment/deployment.ts";
import { getJson, postJson } from "#/github/index.ts";

/** @hime5 repository-ci.deployments.deployments */
const Deployments = Schema.Array(Schema.Struct({ sha: Schema.String }));

/** @hime5 repository-ci.deployments.created */
const Created = Schema.Struct({ id: Schema.Int });

/** @internal */
export const lastRecorded = Effect.fn(
  function* lastRecorded({ environment, task }: DeploymentRecord) {
    const deployments = yield* getJson(Deployments)(
      `deployments?environment=${encodeURIComponent(environment)}&task=${encodeURIComponent(task)}&per_page=1`,
    );
    return pipe(
      Arr.head(deployments),
      Option.map(({ sha }) => sha),
    );
  },
  Effect.tapError(() =>
    Console.log("::warning::The deployments could not be read, so it counts as changed"),
  ),
  Effect.orElseSucceed(Option.none),
);

/** @internal */
export const record = Effect.fn(function* record({ environment, task }: DeploymentRecord) {
  const sha = yield* Config.String("GITHUB_SHA");
  const url = yield* Config.String("RUN_URL");
  const { id } = yield* postJson(Created)({
    path: "deployments",
    body: {
      ref: sha,
      task,
      environment,
      auto_merge: false,
      required_contexts: [],
      production_environment: isProduction(environment),
      description: task,
    },
  });
  yield* postJson(Created)({
    path: `deployments/${String(id)}/statuses`,
    body: { state: "success", log_url: url, auto_inactive: false },
  });
});
