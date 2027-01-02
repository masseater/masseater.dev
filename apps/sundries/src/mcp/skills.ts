import { skillCatalog, withSkills } from "@masseater.dev/mcp-tool-call";
import type { McpServer, McpServerFactory } from "@modelcontextprotocol/server";
import { run } from "@r_masseater/workers-otel/workers-tracing/effect";

import { SERVER_NAME } from "#/config/index.ts";

/** @hime5 sundries.skills.sundries-body */
const SUNDRIES_BODY = `# Using the sundries tools

## Writing for the owner

- \`write_sloppedia_article\` opens a pull request on masseater.dev and merges it when checks pass. It returns the pull request and the page URL.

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
const sundriesSkills = run(
  skillCatalog([
    {
      name: "using-sundries",
      description: "How to use the sundries tools: references, analytics, slides and credentials",
      body: SUNDRIES_BODY,
    },
  ]),
);

/** @hime5 sundries.skills.server-info */
const SERVER_INFO = { name: SERVER_NAME, version: "0.0.0" };

export const sundriesFactory = (register: (server: McpServer) => McpServer): McpServerFactory =>
  withSkills(SERVER_INFO, sundriesSkills)(register);
