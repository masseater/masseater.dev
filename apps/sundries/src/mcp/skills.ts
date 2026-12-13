import { skillCatalog, withSkills } from "@masseater.dev/mcp-tool-call";
import type { McpServer, McpServerFactory } from "@modelcontextprotocol/server";

/** @hime5 sundries.skills.sundries-body */
const SUNDRIES_BODY = `# Using the sundries tools

## Writing for the owner

- Call \`list_sashi_references\` before making something for the owner, to see what they point at.
- \`write_sashi_reference\` and \`write_sloppedia_article\` open a pull request on masseater.dev and merge it when checks pass. They return the pull request and the page URL.

## Reading

- \`read_web_analytics\` returns private numbers. Never copy them into a public place.
- \`search_slides\` finds slides by meaning; \`get_deck\` returns every slide of one deck in page order.
- \`decide\` answers choice questions about given text. It selects among your options and never writes text.

## Credentials

- \`get_access_token\` returns a token for one of the owner's sites. When it returns \`login\`, ask the owner to open \`loginUrl\`, then call again.
- \`mint_github_token\` returns a GitHub token for one of the owner's repositories that lasts one hour. It carries the owner's own access to that repository, issues, Actions and settings included. Use \`write\` to change anything there, \`read\` only to read it. Call again after \`expiresAt\`.
- \`join_tailnet\` returns short-lived credentials for the owner's PC. Follow the steps in its \`publicKey\` field description.
`;

/** @hime5 sundries.skills.sundries-skills */
const sundriesSkills = skillCatalog([
  {
    name: "using-sundries",
    description: "How to use the sundries tools: references, analytics, slides and credentials",
    body: SUNDRIES_BODY,
  },
]);

export const sundriesFactory = (build: () => McpServer): McpServerFactory =>
  withSkills(sundriesSkills)(build);
