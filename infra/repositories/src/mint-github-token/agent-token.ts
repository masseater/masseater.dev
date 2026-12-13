import type { AppPermissions } from "@distilled.cloud/github/apps";
import { Array as Arr, Option, Record as Rec, Schema, pipe } from "effect";

import { PERMISSION_LEVELS } from "#/credential/index.ts";
import type { PermissionLevel } from "#/credential/index.ts";

/** @hime5 repositories.agent-token.agent-mode */
export type AgentMode = PermissionLevel;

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

/** @hime5 repositories.agent-token.ungranted */
const UNGRANTED =
  "the GitHub App installation does not grant these permissions yet; the owner adds them in the App settings and accepts them on the installation";

/** @hime5 repositories.agent-token.granted-permissions */
const GrantedPermissions = Schema.Record(Schema.String, Schema.String);

const covers = (
  granted: Readonly<Record<string, string>>,
  [name, level]: readonly [string, string],
): boolean =>
  pipe(
    Rec.get(granted, name),
    Option.exists((allowed) => allowed === "write" || allowed === level),
  );

export const ungrantedToken = (
  requested: Readonly<Record<string, string>>,
  permissions: AppPermissions,
): Option.Option<AgentToken> => {
  const granted = Option.getOrElse(
    Schema.decodeUnknownOption(GrantedPermissions)(permissions),
    () => ({}),
  );
  return pipe(
    Rec.toEntries(requested),
    Arr.filter((entry) => !covers(granted, entry)),
    Arr.map(([name, level]) => `${name}:${level}`),
    Option.liftPredicate(Arr.isReadonlyArrayNonEmpty),
    Option.map((missing) => failedToken(`${UNGRANTED}: ${Arr.join(missing, ", ")}`)),
  );
};
