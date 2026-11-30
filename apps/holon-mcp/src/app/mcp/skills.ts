import { skillCatalog, withSkills } from "@masseater.dev/mcp-tool-call";
import type { McpServer, McpServerFactory } from "@modelcontextprotocol/server";

const HOLON_BODY = `# Using the holon tools

## Schedules

- \`list_schedules\` shows every schedule with its next and last runs.
- The schedules are defined in \`apps/holon-mcp/src/shared/config/schedules.ts\` in masseater.dev. Change one by editing that file and deploying, not through a tool.
- When a schedule is due, holon queues one request for it, and the project's intake takes it like any other request.
`;

const holonSkills = skillCatalog([
  {
    name: "using-holon",
    description: "How to use the holon tools: schedules and their runs",
    body: HOLON_BODY,
  },
]);

export const holonFactory = (build: () => McpServer): McpServerFactory =>
  withSkills(holonSkills)(build);
