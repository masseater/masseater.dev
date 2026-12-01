# holon-mcp

This workspace is the MCP server `holon.masseater.dev/mcp`. It runs the owner's scheduled tasks. The schedules are defined in `src/shared/config/schedules.ts`. The collector project's schedules sit in `collector-schedules.ts` next to it. A cron every minute queues each due slot. `list_schedules` shows them with their next and last runs. Each prompt is built with `promptOf` from five parts, following the `scheduled-task-prompt` skill.

Keep the portal upstream ID `holon` the same as the end of the dashboard callback that Access DCR allows.

It also holds the request queue. `send_to_claude` and each due slot add a row to the `CLAUDE_REQUESTS` database. The credential broker reaches it through the `ClaudeRequests` entrypoint. The project's intake takes rows with `take_claude_requests`, and a take hands out each row once. Right after new slots are queued, every untaken slot that is not its schedule's newest is closed. Its reply is `後の回にまとめた`, so a backlog of one schedule is handed out as one run. A new row wakes the project's intake only when the last woken intake has taken its rows. It also wakes it when the last wake is more than 60 minutes old, since that intake is taken to have died. The routine API does not say whether a session is still running. This rule keeps at most one intake per project at a time.

The database was cloned from the one the sundries stack created when it was first deployed here. The clone runs only on creation, and the sundries database is retained. It holds every request and reply and cannot be recreated, so it stays protected.

A routine that belongs to a project cannot be started with text through the public fire API. It always answers `403 this project is paused`. Treat that as a limit of the platform. Wake the intake with an empty body, and let it take the queued rows. After a tool is added to an upstream MCP server, the portal keeps its old tool list until the server is synced. The sync is `POST .../mcp/servers/<id>/sync`. The `verify` job `mcp-portal` syncs every time.
