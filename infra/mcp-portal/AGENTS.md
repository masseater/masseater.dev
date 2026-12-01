# @masseater.dev/mcp-portal

This workspace is `mcp.masseater.dev`. It gathers the owner's MCP servers behind one entry.

Give the Cloudflare MCP only the read-only account token `CloudflareReader`. Do not give it write access.

The Access app of the portal is a custom resource, because Alchemy has no `mcp` or `mcp_portal` Access app type. Replace it with the official `Access.Application` and delete the custom resource when alchemy-run/alchemy#3477 ships; the owner approved the switch once it works. (owner, 2026-11-17)
