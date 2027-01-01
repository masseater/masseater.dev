import type { GithubOpContext } from "@distilled.cloud/github";
import { createWorkflowDispatch } from "@distilled.cloud/github/actions";
import { createDispatchEvent } from "@distilled.cloud/github/repos";
import { Effect } from "effect";

import { OWNER } from "#/credential/index.ts";
import type { GitHubGrant } from "#/credential/index.ts";

/** @hime5 repositories.dispatched.dispatch-repository */
export const DISPATCH_REPOSITORY = "masseater.dev";

/** @hime5 repositories.dispatched.dispatch-target */
const DISPATCH_TARGET = { owner: OWNER, repo: DISPATCH_REPOSITORY } as const;

/**
 * @hime5 repositories.dispatched.dispatched
 * @internal
 */
export type Dispatched = Readonly<{
  name: string;
  permissions: GitHubGrant["permissions"];
  send: Effect.Effect<void, never, GithubOpContext>;
}>;

/**
 * @hime5 repositories.dispatched.exposure
 * @internal
 */
export const EXPOSURE: Dispatched = {
  name: "exposure",
  permissions: { contents: "write", metadata: "read" },
  send: createDispatchEvent({ ...DISPATCH_TARGET, event_type: "exposure" }).pipe(Effect.orDie),
};

/** @internal */
export const taskOf = (task: string): Dispatched => ({
  name: task,
  permissions: { actions: "write", metadata: "read" },
  send: createWorkflowDispatch({
    ...DISPATCH_TARGET,
    workflow_id: "task.yml",
    ref: "main",
    inputs: { task, credentials: "repository" },
  }).pipe(Effect.asVoid, Effect.orDie),
});
