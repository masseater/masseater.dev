import type { failedAt } from "@masseater.dev/mcp-tool-call";
import { toolSchemaOf, registeredTool } from "@masseater.dev/mcp-tool-call";
import type { TailnetRpc } from "@masseater.dev/repositories/credential-broker";
import type { McpServer } from "@modelcontextprotocol/server";
import { Effect, Schema } from "effect";

import { brokerFailed, runTool } from "#/api/index.ts";

type JoinedTailnet = Awaited<ReturnType<TailnetRpc["join"]>>;

type UpstreamFailed = ReturnType<ReturnType<typeof failedAt>>;

/** @hime5 sundries.tailnet-tools.one-join */
const ONE_JOIN = 1;

/** @hime5 sundries.tailnet-tools.description */
const DESCRIPTION =
  "Return short-lived credentials to SSH into the owner's Windows PC over the tailnet.";

/** @hime5 sundries.broker-credentials.tailnet-tools.tailnet-input */
const TailnetInput = Schema.Struct({
  publicKey: Schema.String.annotate({
    description:
      "The ssh-ed25519 line of ~/.ssh/win.pub. Then run tailscale up --client-id=<clientId> --id-token=<idToken> --advertise-tags=<tags joined with commas>, write sshCertificate to ~/.ssh/win-cert.pub and ssh win. idToken lasts 5 minutes",
  }),
});

/** @hime5 sundries.tailnet-tools.input-schema */
const INPUT_SCHEMA = toolSchemaOf(TailnetInput);

/** @hime5 sundries.tailnet-tools.output-schema */
const OUTPUT_SCHEMA = toolSchemaOf(
  Schema.Struct({
    clientId: Schema.String,
    idToken: Schema.String,
    tags: Schema.Array(Schema.String),
    sshUser: Schema.String,
    sshCertificate: Schema.String,
    expiresAt: Schema.String,
  }),
);

/** @hime5 sundries.broker-credentials.tailnet-tools.tailnet */
export type Tailnet = Readonly<{ join: (publicKey: string) => Promise<JoinedTailnet> }>;

const join =
  (tailnet: Tailnet) =>
  (publicKey: string): Effect.Effect<JoinedTailnet, UpstreamFailed> =>
    Effect.tryPromise({ try: () => tailnet.join(publicKey), catch: brokerFailed });

export const registerTailnetTools = (tailnet: Tailnet): ((server: McpServer) => McpServer) =>
  registeredTool(
    {
      name: "join_tailnet",
      description: DESCRIPTION,
      inputSchema: INPUT_SCHEMA,
      outputSchema: OUTPUT_SCHEMA,
      annotations: { readOnlyHint: false, openWorldHint: true },
    },
    (input) => join(tailnet)(input.publicKey).pipe(runTool({ count: () => ONE_JOIN })),
  );
