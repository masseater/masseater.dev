import { Config, Effect, Schema } from "effect";

import { isProduction } from "#/deployment/deployment.ts";
import type { DeploymentRecord } from "#/deployment/deployment.ts";
import { postJson } from "#/github/index.ts";

/** @hime5 repository-ci.deployments.created */
const Created = Schema.Struct({ id: Schema.Int });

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
