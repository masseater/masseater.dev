import { Array as Arr, Console, Effect, Option, Schema, pipe } from "effect";

import { getJson } from "#/github/index.ts";

import type { DeploymentRecord } from "./deployment.ts";

/** @hime5 repository-ci.deployments.deployments */
const Deployments = Schema.Array(Schema.Struct({ sha: Schema.String }));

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
