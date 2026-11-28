import { skillCatalog, withSkills } from "@masseater.dev/mcp-tool-call";
import type { McpServer, McpServerFactory } from "@modelcontextprotocol/server";

const SUNDRIES_BODY = `# Using the sundries tools

## Claude requests

- Call \`send_to_claude\` to hand work to the owner's Claude Code project. It returns an id. Read the answer later with \`list_claude_replies\`; do not wait for it in the same turn.
- Pass \`schedule\` instead of \`text\` to run a saved schedule now.
- Call \`list_schedules\` before \`save_schedule\`. \`save_schedule\` creates a schedule from a new id, or changes only the fields you give. \`enabled: false\` stops it.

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

const ROUTINE_BODY = `# Answering Claude requests

You are the claude.ai routine of a project. A request was queued for you with \`send_to_claude\`.

1. Call \`take_claude_requests\` once. It returns every untaken request of your project, oldest first, and marks them taken.
2. Do each request in order.
3. Answer each with \`reply_to_request\`: the id, the result, and the URL of your thread when you know it. Give URLs of what you made, or the questions you need answered.
4. If \`replied\` is false, the id does not exist. Do not retry with another id.
`;

const sundriesSkills = skillCatalog([
  {
    name: "using-sundries",
    description:
      "How to use the sundries tools: Claude requests, schedules, references, analytics, slides and credentials",
    body: SUNDRIES_BODY,
  },
]);

const routineSkills = skillCatalog([
  {
    name: "answering-claude-requests",
    description: "How the routine takes queued requests and answers each one",
    body: ROUTINE_BODY,
  },
]);

export const sundriesFactory = (build: () => McpServer): McpServerFactory =>
  withSkills(sundriesSkills)(build);

export const routineFactory = (build: () => McpServer): McpServerFactory =>
  withSkills(routineSkills)(build);
