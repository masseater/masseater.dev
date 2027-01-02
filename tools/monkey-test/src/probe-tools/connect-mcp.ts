import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { Effect } from "effect";
import type { Scope } from "effect";

import { outcomeOfError } from "#/probe-tools/outcome.ts";
import type { Outcome } from "#/probe-tools/outcome.ts";

/** @hime5 monkey-test.connect-mcp.mcp-path */
const MCP_PATH = "/mcp";

/** @hime5 monkey-test.connect-mcp.endpoint */
export type Endpoint = Readonly<{ host: string; token: string }>;

const connecting = Effect.fn(function* connecting(
  endpoint: Endpoint,
): Effect.fn.Return<Client, Outcome> {
  const client = new Client({ name: "monkey-test", version: "0.0.0" });
  const transport = new StreamableHTTPClientTransport(
    new URL(`https://${endpoint.host}${MCP_PATH}`),
    { requestInit: { headers: { Authorization: `Bearer ${endpoint.token}` } } },
  );
  yield* Effect.tryPromise({ try: () => client.connect(transport), catch: outcomeOfError });
  return client;
});

const connected = (endpoint: Endpoint): Effect.Effect<Client, Outcome, Scope.Scope> =>
  Effect.acquireRelease(connecting(endpoint), (client) => Effect.promise(() => client.close()));

/** @internal */
export const connectMcp = connected;
