import type { failedAt } from "@masseater.dev/mcp-tool-call";
import { writeHints, toolSchemaOf, registeredTool } from "@masseater.dev/mcp-tool-call";
import type { AgentGitHubRpc } from "@masseater.dev/repositories/credential-broker";
import type { McpServer } from "@modelcontextprotocol/server";
import { Effect, Match, Schema } from "effect";

import { brokerFailed, runTool } from "#/api/index.ts";

type AgentMode = Parameters<AgentGitHubRpc["token"]>[0]["mode"];
type AgentToken = Awaited<ReturnType<AgentGitHubRpc["token"]>>;
type AgentTokenRequest = Parameters<AgentGitHubRpc["token"]>[0];

type UpstreamFailed = ReturnType<ReturnType<typeof failedAt>>;

/** @hime5 sundries.github-token-tools.one-token */
const ONE_TOKEN = 1;

/** @hime5 sundries.github-token-tools.modes */
const MODES = ["read", "write"] as const satisfies readonly AgentMode[];

/** @hime5 sundries.github-token-tools.repository-name */
const REPOSITORY_NAME = /^[\w.-]+$/u;

/** @hime5 sundries.github-token-tools.description */
const DESCRIPTION =
  "Return a GitHub token that lasts one hour and reaches only one of the owner's repositories, with the owner's own access to it: code, pull requests, issues, Actions and their secrets and variables, checks, statuses, deployments, environments, Pages and the repository settings.";

/** @hime5 sundries.broker-credentials.github-token-tools.git-hub-token-input */
const GitHubTokenInput = Schema.Struct({
  repository: Schema.NonEmptyString.check(Schema.isPattern(REPOSITORY_NAME)).annotate({
    description:
      'Repository name without the owner, such as "masseater.dev". Clone with https://x-access-token:<token>@github.com/masseater/<repository>.git and call again after expiresAt',
  }),
  mode: Schema.optionalKey(Schema.Literals(MODES)).annotate({
    description:
      "read: read everything above except secrets. write (default): also change all of it, including workflow files and secrets",
  }),
});

/** @hime5 sundries.github-token-tools.input-schema */
const INPUT_SCHEMA = toolSchemaOf(GitHubTokenInput);

/** @hime5 sundries.github-token-tools.output-schema */
const OUTPUT_SCHEMA = toolSchemaOf(
  Schema.Struct({
    repository: Schema.String,
    mode: Schema.Literals(MODES),
    token: Schema.String,
    expiresAt: Schema.String,
  }),
);

type IssuedToken = Omit<Extract<AgentToken, Readonly<{ status: "ok" }>>, "status">;

const issued = (token: AgentToken): Effect.Effect<IssuedToken, UpstreamFailed> =>
  Match.value(token).pipe(
    Match.discriminatorsExhaustive("status")({
      failed: ({ message }) => Effect.fail(brokerFailed(new Error(message))),
      ok: ({ repository, mode, token: value, expiresAt }) =>
        Effect.succeed({ repository, mode, token: value, expiresAt }),
    }),
  );

/** @hime5 sundries.broker-credentials.github-token-tools.git-hub-tokens */
export type GitHubTokens = Readonly<{
  token: (request: AgentTokenRequest) => Promise<AgentToken>;
}>;

const mint =
  (tokens: GitHubTokens) =>
  (request: AgentTokenRequest): Effect.Effect<IssuedToken, UpstreamFailed> =>
    Effect.tryPromise({
      try: (): Promise<AgentToken> => tokens.token(request),
      catch: brokerFailed,
    }).pipe(Effect.flatMap(issued));

export const registerGitHubTokenTools = (
  tokens: GitHubTokens,
): ((server: McpServer) => McpServer) =>
  registeredTool(
    {
      name: "mint_github_token",
      description: DESCRIPTION,
      inputSchema: INPUT_SCHEMA,
      outputSchema: OUTPUT_SCHEMA,
      annotations: writeHints(),
    },
    (input) =>
      mint(tokens)({ repository: input.repository, mode: input.mode ?? "write" }).pipe(
        runTool({ count: () => ONE_TOKEN }),
      ),
  );
