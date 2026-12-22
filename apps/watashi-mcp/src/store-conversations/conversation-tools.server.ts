import { one, readOnlyHints, toolSchemaOf, registeredTool } from "@masseater.dev/mcp-tool-call";
import type { McpServer } from "@modelcontextprotocol/server";
import { Option, pipe } from "effect";

import type { ToolRun } from "#/api/index.server.ts";
import { readConversation, searchConversations } from "#/conversation/index.server.ts";
import type { ConversationObjects } from "#/conversation/index.server.ts";
import {
  ConversationReadOutput,
  ConversationReadToolInput,
  ConversationSearchInput,
  ConversationSearchOutput,
  ownerRequestOf,
} from "#/conversation/index.ts";
import type { Database } from "#/db/index.server.ts";

/** @hime5 watashi-mcp.store-conversations.conversation-tools.run */
export type Run = ToolRun<Database | ConversationObjects>;

/** @hime5 watashi-mcp.conversation-tools.server.default-kind */
const DEFAULT_KIND = "claude-code";

const registerSearch = (runTool: Run): ((server: McpServer) => McpServer) =>
  registeredTool(
    {
      name: "conversation_search",
      description:
        "Find what the owner said to AI in past conversations, with the session and the cursor to read on from.",
      inputSchema: toolSchemaOf(ConversationSearchInput),
      outputSchema: toolSchemaOf(ConversationSearchOutput),
      annotations: readOnlyHints(),
    },
    (input) =>
      searchConversations({
        kind: DEFAULT_KIND,
        question: input.question,
        from: Option.fromUndefinedOr(input.from),
        to: Option.fromUndefinedOr(input.to),
      }).pipe(runTool({ count: ({ hits }) => hits.length })),
  );

const registerRead = (runTool: Run): ((server: McpServer) => McpServer) =>
  registeredTool(
    {
      name: "conversation_read",
      description: "Read the owner's own utterances in one conversation with AI, a page at a time.",
      inputSchema: toolSchemaOf(ConversationReadToolInput),
      outputSchema: toolSchemaOf(ConversationReadOutput),
      annotations: readOnlyHints(),
    },
    (input) => readConversation(ownerRequestOf(input)).pipe(runTool({ count: one })),
  );

export const registerConversationTools =
  (runTool: Run): ((server: McpServer) => McpServer) =>
  (server) =>
    pipe(server, registerSearch(runTool), registerRead(runTool));
