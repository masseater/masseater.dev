import { Octokit } from "@octokit/rest";
import { Effect, Option, Schema, pipe } from "effect";
import { constVoid } from "effect/Function";

import { GITHUB_APP_NAME } from "#/config/index.ts";
import { GitHubRequestFailed } from "#/land-queued-pulls/model/index.ts";

/** @hime5 repositories.scope.scope */
export type Scope = Readonly<{ client: Octokit; repo: string; defaultBranch: string }>;

/** @hime5 repositories.scope.target */
export type Target = Readonly<{ id: string; repo: string; defaultBranch: string }>;

/** @hime5 repositories.scope.fields */
export type Fields = Readonly<Record<string, string | number>>;

/** @hime5 repositories.scope.note */
export type Note = Readonly<{ event: string; fields: Fields }>;

/** @hime5 repositories.scope.page-size */
export const PAGE_SIZE = 100;

/** @hime5 repositories.scope.not-found */
export const NOT_FOUND = 404;

const isHttpFailure = Schema.is(Schema.Struct({ status: Schema.Finite }));

const statusOf = (cause: unknown): Readonly<{ status?: number }> =>
  pipe(
    Option.liftPredicate(cause, isHttpFailure),
    Option.match({ onNone: () => ({}), onSome: ({ status }) => ({ status }) }),
  );

export const clientOf = (token: string): Octokit => {
  const client = new Octokit({ auth: token, userAgent: GITHUB_APP_NAME });
  client.log.error = constVoid;
  return client;
};

export const github = <Value>(
  call: () => Promise<Value>,
): Effect.Effect<Value, GitHubRequestFailed> =>
  Effect.tryPromise({
    try: call,
    catch: (cause) =>
      GitHubRequestFailed.make({
        message: String(cause),
        ...statusOf(cause),
      }),
  });

export const info = ({ event, fields }: Note): Effect.Effect<void> =>
  Effect.logInfo(event).pipe(Effect.annotateLogs(fields));

export const warn = ({ event, fields }: Note): Effect.Effect<void> =>
  Effect.logWarning(event).pipe(Effect.annotateLogs(fields));
