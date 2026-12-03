# claude-harness

This workspace holds the Claude Code settings of this repository and the headers helper that `.mcp.json` runs for the Cloudflare MCP servers. Hooks do not live here, except the SessionStart hook that loads TanStack Intent's skill catalog: plugins of masseater/skills carry them, and msch's `project-claude-extensions` check fails a hook or skill added to `.claude`.
