import { skillCatalog, withSkills } from "@masseater.dev/mcp-tool-call";
import type { McpServer, McpServerFactory } from "@modelcontextprotocol/server";
import { run } from "@r_masseater/workers-otel/workers-tracing/effect";

import { SITE_NAME, SITE_ORIGIN } from "#/config/index.ts";

/** @hime5 watashi-mcp.watashi-server.server.body */
const BODY = `# Using the watashi tools

watashi holds the owner's life records, AI work memos, past conversations and household ledger.

## Life records

- Call \`life_write\` to save what the owner says happened, ate, spent, planned or decided. Save it when it is said; do not wait to be asked.
- Call \`life_recall\` to answer a question about the owner's past. Pass the question as a sentence and a period when you know it.
- Call \`life_review\` for a digest of a period: open todos, upcoming plans and counts by kind.
- Call \`life_trend\` for one metric over time.
- To correct a record, write it again with its \`ref\` from \`life_recall\`. Do not write a second record.

## AI work memos

- Call \`memory_read\` before starting work. Pass \`detail: "index"\` to browse a project, search other projects with two to four short keywords, and read in full only the memos that help.
- Call \`memory_write\` when the owner decides something (\`kind: decision\`) or you verify a conclusion from sources (\`kind: finding\`, with \`sources\` and \`asOf\`). One memo per subject, replacing the memo of the same name. Always pass \`tags\`.
- A memo with a \`group\` is restricted. Pass the same \`group\` to read or write it, and never a group you were not given.
- Call \`memory_revise\` only to retract a wrong memo, restore an earlier revision or unrestrict a memo at the owner's word.
- To copy many memos from elsewhere, such as a claude.ai project memory, do not call \`memory_write\` once per memo. Send \`PUT https://watashi.masseater.dev/api/memories\` with the Access service token headers \`CF-Access-Client-Id\` and \`CF-Access-Client-Secret\` and the body \`{"memos": [...]}\`, each element shaped like the \`memory_write\` input, about 50 per request. Retract a memo that is gone with \`retract: true\` and a \`reason\`. Writes are idempotent, so after a 422 fix the element that \`errorTag\` names and send the whole batch again.
- Call \`profile\` to learn how the owner wants to be worked with. Pass a topic to get only the related traits.

## Conversations

- Call \`conversation_search\` to find past conversations by meaning, then \`conversation_read\` with the session it returns.

## Money

- Call \`money_report\` for income, spending and balances over months.
- Call \`money_import\` to load a statement CSV. If rows come back as unmatched, add rules with \`money_settings\` and import nothing again; rules reapply to existing rows.
- Call \`money_settings\` to create accounts, record balances, fix a category or add a rule. Create an account before importing to it.
`;

/** @hime5 watashi-mcp.watashi-server.server.watashi-skills */
const watashiSkills = run(
  skillCatalog([
    {
      name: "using-watashi",
      description:
        "How to record and recall the owner's life, work memos, conversations and money with the watashi tools",
      body: BODY,
    },
  ]),
);

/** @hime5 watashi-mcp.watashi-server.server.server-info */
const SERVER_INFO = { name: SITE_NAME, version: "0.0.0", websiteUrl: SITE_ORIGIN };

/** @internal */
export const watashiServer = (register: (server: McpServer) => McpServer): McpServerFactory =>
  withSkills(SERVER_INFO, watashiSkills)(register);
