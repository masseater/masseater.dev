# twilog-mcp

This workspace is the MCP server `twilog.masseater.dev/mcp`. With one tool, it searches the owner's X accounts on Twilog. To add an account, add it to `TWILOG_ACCOUNTS` and have the owner log in to the credential broker once with that account.

The upstream accepts only OAuth (DCR and PKCE), so there is no API key. The broker holds the tokens as `twilog/<account>` in `infra/repositories/src/app/oauth-targets.ts`, and the owner logs in at `https://credentials.masseater.dev/access-oauth/login?site=twilog%2F<account>`.
