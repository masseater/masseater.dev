import type { Octokit } from "@octokit/rest";
import { Effect } from "effect";

export type Scope = Readonly<{ client: Octokit; repo: string; defaultBranch: string }>;

export type Target = Readonly<{ id: string; repo: string; defaultBranch: string }>;

export type Fields = Readonly<Record<string, string | number>>;

export type Note = Readonly<{ event: string; fields: Fields }>;

export const PAGE_SIZE = 100;

export const info = ({ event, fields }: Note): Effect.Effect<void> =>
  Effect.logInfo(event).pipe(Effect.annotateLogs(fields));

export const warn = ({ event, fields }: Note): Effect.Effect<void> =>
  Effect.logWarning(event).pipe(Effect.annotateLogs(fields));
