import { Octokit } from "@octokit/rest";
import { Effect, Option, Schema, pipe } from "effect";

import { GitHubRequestFailed } from "#/features/land-queued-pulls/model/gateway.ts";
import { GITHUB_APP_NAME } from "#/shared/config/index.ts";

export type Scope = Readonly<{ client: Octokit; repo: string; defaultBranch: string }>;

export type Target = Readonly<{ id: string; repo: string; defaultBranch: string }>;

export type Fields = Readonly<Record<string, string | number>>;

export type Note = Readonly<{ event: string; fields: Fields }>;

export const PAGE_SIZE = 100;

const isHttpFailure = Schema.is(Schema.Struct({ status: Schema.Finite }));

const statusOf = (cause: unknown): Readonly<{ status?: number }> =>
  pipe(
    Option.liftPredicate(cause, isHttpFailure),
    Option.match({ onNone: () => ({}), onSome: ({ status }) => ({ status }) }),
  );

export const clientOf = (token: string): Octokit =>
  new Octokit({ auth: token, userAgent: GITHUB_APP_NAME });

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
