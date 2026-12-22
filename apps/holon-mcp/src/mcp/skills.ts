import { skillCatalog, withSkills } from "@masseater.dev/mcp-tool-call";
import type { McpServer, McpServerFactory } from "@modelcontextprotocol/server";

import { SERVER_NAME } from "#/config/index.ts";

/** @hime5 holon-mcp.skills.holon-body */
const HOLON_BODY = `# Using the holon tools

## Claude requests

- Call \`send_to_claude\` to hand work to the owner's Claude Code project. It returns an id. Read the answer later with \`list_claude_replies\`; do not wait for it in the same turn.
- The project's intake calls \`take_claude_requests\`, which hands out each request once. When a schedule has several waiting slots, only the newest stays; the older ones are closed with a reply.
- The thread that did the work calls \`reply_to_request\` with the id, the reply and its thread URL.

## Schedules

- \`list_schedules\` shows every schedule with its next and last runs.
- The schedules are defined in \`apps/holon-mcp/src/config/schedules.ts\` in masseater.dev. Change one by editing that file and deploying, not through a tool.
- When a schedule is due, holon queues one request for it, and the project's intake takes it like any other request.
`;

/** @hime5 holon-mcp.skills.holon-skills */
const holonSkills = skillCatalog([
  {
    name: "using-holon",
    description: "How to use the holon tools: Claude requests, schedules and their runs",
    body: HOLON_BODY,
  },
]);

/** @hime5 holon-mcp.skills.server-info */
const SERVER_INFO = { name: SERVER_NAME, version: "0.0.0" };

export const holonFactory = (register: (server: McpServer) => McpServer): McpServerFactory =>
  withSkills(SERVER_INFO, holonSkills)(register);
