import { skillCatalog, withSkills } from "@masseater.dev/mcp-tool-call";
import type { McpServer, McpServerFactory } from "@modelcontextprotocol/server";

const SUNDRIES_BODY = `# Using the sundries tools

## Claude requests

- Call \`send_to_claude\` to hand work to the owner's Claude Code project. It returns an id. Read the answer later with \`list_claude_replies\`; do not wait for it in the same turn.
- Pass \`schedule\` instead of \`text\` to run a defined schedule now.
- \`list_schedules\` shows the schedules with their next and last runs. They are defined in \`apps/sundries/src/shared/config/schedules.ts\` in masseater.dev; change one by editing that file and deploying, not through a tool.

## Writing for the owner

- Call \`list_sashi_references\` before making something for the owner, to see what they point at.
- \`write_sashi_reference\` and \`write_sloppedia_article\` open a pull request on masseater.dev and merge it when checks pass. They return the pull request and the page URL.

## Reading

- \`read_web_analytics\` returns private numbers. Never copy them into a public place.
- \`search_slides\` finds slides by meaning; \`get_deck\` returns every slide of one deck in page order.
- \`decide\` answers choice questions about given text. It selects among your options and never writes text.

## Credentials

- \`get_access_token\` returns a token for one of the owner's sites. When it returns \`login\`, ask the owner to open \`loginUrl\`, then call again.
- \`join_tailnet\` returns short-lived credentials for the owner's PC. Follow the steps in its \`publicKey\` field description.
`;

const sundriesSkills = skillCatalog([
  {
    name: "using-sundries",
    description:
      "How to use the sundries tools: Claude requests, schedules, references, analytics, slides and credentials",
    body: SUNDRIES_BODY,
  },
]);

export const sundriesFactory = (build: () => McpServer): McpServerFactory =>
  withSkills(sundriesSkills)(build);
