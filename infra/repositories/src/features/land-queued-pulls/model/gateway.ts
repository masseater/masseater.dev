import type { Effect, Option } from "effect";
import { Schema } from "effect";

import type { Batch } from "#/features/land-queued-pulls/model/batch-pull.ts";
import type { PullRequest } from "#/features/land-queued-pulls/model/pull-request.ts";

const taggedError = Schema.TaggedError;

export class GitHubRequestFailed extends taggedError<
  GitHubRequestFailed,
  { readonly brand: unique symbol }
>()("GitHubRequestFailed", {
  message: Schema.String,
  status: Schema.optionalKey(Schema.Finite),
}) {}

export type Found = Readonly<{ pull: PullRequest; reason: string }>;

export type Dropped = Readonly<{ batch: Batch; reason: string }>;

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

export type Context = Readonly<{
  defaultBranch: string;
  redMain: boolean;
  required: ReadonlySet<string>;
}>;

export type Landed = Readonly<{ pull: PullRequest; sha: string }>;
