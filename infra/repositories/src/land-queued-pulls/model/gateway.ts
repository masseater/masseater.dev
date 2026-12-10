import type { Effect, Option } from "effect";
import { Schema } from "effect";

import type { Batch } from "#/land-queued-pulls/model/batch-pull.ts";
import type { PullRequest } from "#/land-queued-pulls/model/pull-request.ts";

const taggedError = Schema.TaggedError;

export class GitHubRequestFailed extends taggedError<
  GitHubRequestFailed,
  { readonly brand: unique symbol }
>()("GitHubRequestFailed", {
  message: Schema.String,
  status: Schema.optionalKey(Schema.Finite),
}) {}

/** @hime5 repositories.model.gateway.found */
export type Found = Readonly<{ pull: PullRequest; reason: string }>;

/** @hime5 repositories.model.gateway.dropped */
export type Dropped = Readonly<{ batch: Batch; reason: string }>;

/** @hime5 repositories.model.gateway.gateway */
export type Gateway = Readonly<{
  listOpen: Effect.Effect<readonly PullRequest[], GitHubRequestFailed>;
  wasMerged: (branch: string) => Effect.Effect<boolean, GitHubRequestFailed>;
  retarget: (pull: PullRequest) => Effect.Effect<void, GitHubRequestFailed>;
  report: (found: Found) => Effect.Effect<void>;
  disableAutoMerge: (pull: PullRequest) => Effect.Effect<void>;
  staleness: (pull: PullRequest) => Effect.Effect<Option.Option<string>>;
  updateBranch: (found: Found) => Effect.Effect<void>;
  merge: (pull: PullRequest) => Effect.Effect<Option.Option<string>>;
  inFlight: Effect.Effect<Option.Option<Batch>, GitHubRequestFailed>;
  openBatch: (pulls: readonly PullRequest[]) => Effect.Effect<Option.Option<Batch>>;
  fastForward: (batch: Batch) => Effect.Effect<boolean>;
  abandon: (dropped: Dropped) => Effect.Effect<void>;
}>;

/** @hime5 repositories.model.gateway.context */
export type Context = Readonly<{
  defaultBranch: string;
  redMain: boolean;
  required: ReadonlySet<string>;
}>;

/** @hime5 repositories.model.gateway.landed */
export type Landed = Readonly<{ pull: PullRequest; sha: string }>;
