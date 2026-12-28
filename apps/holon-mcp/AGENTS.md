# holon-mcp

This workspace deploys [npm:@r_masseater/holon](npm:@r_masseater/holon), the MCP server that passes requests between AI agents, to `holon.masseater.dev/mcp`. The tools, the tables and the Worker are in its source at [masseater/agent-plugins](github:masseater/agent-plugins/libs/holon); change them there. Only the domain, the database, Access and the wake target are here.

- Never write the roles, the members or the text of a request here, because this repository is public. An agent registers them with `save_role` and `save_member`.
- The database holds every request and reply and cannot be recreated, so it stays protected.
- When a new version of the package adds a migration, copy it unchanged into `migrations/` under the same name. `src/migrations.test.ts` fails until it is there.
- Keep the portal upstream ID `holon` the same as the end of the dashboard callback that Access DCR allows.
- After a tool changes, the portal keeps its old tool list until the server is synced with `POST .../mcp/servers/<id>/sync`.
