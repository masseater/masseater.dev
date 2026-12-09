import { Option, Schema } from "effect";

import { PERMISSION_LEVELS } from "#/credential/index.ts";
import type { PermissionLevel } from "#/credential/index.ts";

/** @hime5 repositories.agent-token.agent-mode */
export type AgentMode = PermissionLevel;

/** @hime5 repositories.agent-token.agent-permissions */
export const AGENT_PERMISSIONS = {
  read: { contents: "read", pull_requests: "read", metadata: "read" },
  write: { contents: "write", pull_requests: "write", metadata: "read" },
} as const satisfies Readonly<Record<AgentMode, Readonly<Record<string, AgentMode>>>>;

/** @hime5 repositories.agent-token.repository-name */
const REPOSITORY_NAME = /^[\w.-]+$/u;

/** @hime5 repositories.agent-token.repository-pattern */
const RepositoryPattern = Schema.isPattern(REPOSITORY_NAME);

/** @hime5 repositories.agent-token.agent-request */
export const AgentRequest = Schema.Struct({
  repository: Schema.NonEmptyString.check(RepositoryPattern),
  mode: Schema.Literals(PERMISSION_LEVELS),
});

export type AgentTokenRequest = typeof AgentRequest.Type;

/** @hime5 repositories.agent-token.agent-token */
export type AgentToken =
  | Readonly<{
      status: "ok";
      repository: string;
      mode: AgentMode;
      token: string;
      expiresAt: string;
    }>
  | Readonly<{ status: "failed"; message: string }>;

/** @hime5 repositories.agent-token.invalid-request */
export const INVALID_REQUEST =
  'repository must be one repository name without the owner, such as "masseater.dev", and mode must be read or write';

export const failedToken = (message: string): AgentToken => ({ status: "failed", message });

/** @hime5 repositories.agent-token.failure */
const Failure = Schema.Struct({ message: Schema.String });

export const failureMessage = (failure: unknown): string =>
  Option.match(Schema.decodeUnknownOption(Failure)(failure), {
    onNone: () => String(failure),
    onSome: ({ message }) => message,
  });
