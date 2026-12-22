import type { failedAt } from "@masseater.dev/mcp-tool-call";
import { toolSchemaOf, registeredTool } from "@masseater.dev/mcp-tool-call";
import type { accessSites } from "@masseater.dev/repositories/access-sites";
import type { AccessOAuthRpc } from "@masseater.dev/repositories/credential-broker";
import type { McpServer } from "@modelcontextprotocol/server";
import { Effect, Match, Schema } from "effect";

import { brokerFailed, runTool } from "#/api/index.ts";

import { AccessTokenInput } from "./access-token-input.ts";

type SiteToken = Awaited<ReturnType<AccessOAuthRpc["token"]>>;

type UpstreamFailed = ReturnType<ReturnType<typeof failedAt>>;
type AccessSite = ReturnType<typeof accessSites>[number];

/** @hime5 sundries.access-token-tools.one-token */
const ONE_TOKEN = 1;

/** @hime5 sundries.access-token-tools.description */
const DESCRIPTION =
  "Return an OAuth access token for one of the owner's sites behind Cloudflare Access.";

/** @hime5 sundries.access-token-tools.input-schema */
const INPUT_SCHEMA = toolSchemaOf(AccessTokenInput);

/** @hime5 sundries.access-token-tools.output-schema */
const OUTPUT_SCHEMA = toolSchemaOf(
  Schema.Struct({
    status: Schema.Literals(["ok", "login"]).annotate({
      description: "login: the owner must open loginUrl once, then call again",
    }),
    site: Schema.String,
    accessToken: Schema.optionalKey(Schema.String),
    expiresAt: Schema.optionalKey(Schema.String),
    loginUrl: Schema.optionalKey(Schema.String),
  }),
);

type IssuedToken = Exclude<SiteToken, Readonly<{ status: "failed" }>>;

const issued = (token: SiteToken): Effect.Effect<IssuedToken, UpstreamFailed> =>
  Match.value(token).pipe(
    Match.discriminator("status")("failed", ({ message }) =>
      Effect.fail(brokerFailed(new Error(message))),
    ),
    Match.orElse((rest) => Effect.succeed(rest)),
  );

/** @hime5 sundries.broker-credentials.access-token-tools.access-tokens */
export type AccessTokens = Readonly<{ token: (site: AccessSite) => Promise<SiteToken> }>;

const siteToken =
  (tokens: AccessTokens) =>
  (site: AccessSite): Effect.Effect<IssuedToken, UpstreamFailed> =>
    Effect.tryPromise({
      try: (): Promise<SiteToken> => tokens.token(site),
      catch: brokerFailed,
    }).pipe(Effect.flatMap(issued));

export const registerAccessTokenTools = (
  tokens: AccessTokens,
): ((server: McpServer) => McpServer) =>
  registeredTool(
    {
      name: "get_access_token",
      description: DESCRIPTION,
      inputSchema: INPUT_SCHEMA,
      outputSchema: OUTPUT_SCHEMA,
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    (input) => siteToken(tokens)(input.site).pipe(runTool({ count: () => ONE_TOKEN })),
  );
