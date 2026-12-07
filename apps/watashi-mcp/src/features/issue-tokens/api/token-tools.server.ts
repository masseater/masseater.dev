import { one, WRITE, toolSchemaOf, registeredTool } from "@masseater.dev/mcp-tool-call";
import { CONVERSATION_WRITE_SCOPE, Label, TOKEN_SCOPES } from "@masseater.dev/watashi-protocol";
import type { CallToolResult, McpServer } from "@modelcontextprotocol/server";
import { Option, Schema } from "effect";

import type { ToolRun } from "#/shared/api/index.server.ts";
import type { Database } from "#/shared/db/index.server.ts";

import { mintToken } from "./api-token-api.server.ts";

const TOOL = "api_token_issue";

const DEFAULT_SCOPE = CONVERSATION_WRITE_SCOPE;

const IssueInput = Schema.Struct({
  scope: Schema.optional(
    Schema.Literals(TOKEN_SCOPES).annotate({
      description:
        "conversation:write (default): PUT https://watashi-intake.masseater.dev/api/conversations. memory:write: PUT https://watashi-intake.masseater.dev/api/memories. The token is shown once; send it as Authorization: Bearer and revoke it with watashi token revoke <id>",
    }),
  ),
  label: Schema.optional(Label.annotate({ description: "What the token is for, such as cloud" })),
});

const IssueOutput = Schema.Struct({
  id: Schema.String.annotate({ description: "Pass to watashi token revoke" }),
  token: Schema.String.annotate({ description: "Shown once. Send as Authorization: Bearer" }),
  scope: Schema.String,
  label: Schema.String,
});

type IssueRequest = typeof IssueInput.Type;

const ISSUE_SCHEMA = toolSchemaOf(IssueInput);

const OUTPUT_SCHEMA = toolSchemaOf(IssueOutput);

const DESCRIPTION = "Issue a token for the watashi HTTP API.";

const issuing =
  (runTool: ToolRun<Database>) =>
  (input: IssueRequest): Promise<CallToolResult> =>
    mintToken({
      scope: Option.getOrElse(Option.fromUndefinedOr(input.scope), () => DEFAULT_SCOPE),
      label: Option.getOrElse(Option.fromUndefinedOr(input.label), () => ""),
    }).pipe(runTool({ count: one }));

export const registerTokenTools = (
  runTool: ToolRun<Database>,
): ((server: McpServer) => McpServer) =>
  registeredTool(
    {
      name: TOOL,
      description: DESCRIPTION,
      inputSchema: ISSUE_SCHEMA,
      outputSchema: OUTPUT_SCHEMA,
      annotations: WRITE,
    },
    (input) => issuing(runTool)(input),
  );
