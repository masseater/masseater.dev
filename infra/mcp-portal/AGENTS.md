# @masseater.dev/mcp-portal

This workspace is `mcp.masseater.dev`. It gathers the owner's MCP servers behind one entry.

Give the Cloudflare MCP only the read-only account token `CloudflareReader`. Do not give it write access.

The Access app of the portal is a custom resource, because Alchemy has no `mcp` or `mcp_portal` Access app type. Replace it with the official `Access.Application` and delete the custom resource when alchemy-run/alchemy#3477 ships; the owner approved the switch once it works.

- Every server goes through the same user OAuth. Set `onBehalf: false` so that an administrator authenticates a server once in the dashboard and every client reuses it. A server with manual OAuth and no DCR, such as the official Gmail MCP, needs per-user authentication.
- The managed OAuth `allowedUris` of an MCP Access app need the dashboard callback `https://dash.cloudflare.com/<account>/one/access-controls/ai-controls/mcp-server/oauth-callback/<server-id>` and the claude.ai callback `https://claude.ai/api/mcp/auth_callback`. Put `/.well-known/oauth-protected-resource/mcp` and `/.well-known/oauth-authorization-server` in the same path app (`McpPathAccess`), or the site-wide `WebAccess` redirects them.
- Keep the diff of the custom resources on the default props comparison. An always-update diff sent a PUT to every Access app at each deploy and made connected users authorize again.
- A better-auth MCP server needs the `global_fetch_strictly_public` flag, because `requireMcpAuth` fetches its own JWKS.
- A server added later does not appear in the sessions of clients that are already connected. The owner enables it on the `https://mcp.masseater.dev/authorize?elicitationId=...` page that `portal_toggle_servers` returns. The cloud token cannot read Access, so read the production configuration and failures from the `portal-status` task, run by dispatching the `task` workflow with the `mcp-portal` credentials.
- `Tool "<name>" not found` from `portal_codemode_execute` is the answer to a name that `portal_codemode_search` does not list, such as a guessed or removed tool, not a failure of the portal or the server.
- Agents without a browser come in with the service token `McpServiceToken`, through the one policy named `MCP_SERVICE_TOKEN_POLICY` from `@masseater.dev/exposure-protocol/service-token`, which sits on the portal app and on every server app. Its client id and secret are kept only in the broker's Secrets Store and shown on portal.masseater.dev/credentials. Cloudflare returns the secret only when the token is created or rotated, so rotate it by raising `clientSecretVersion`.
