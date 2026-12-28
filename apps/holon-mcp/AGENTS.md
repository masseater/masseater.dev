# holon-mcp

This workspace is the MCP server `holon.masseater.dev/mcp`. It holds the owner's requests to Claude and can queue them on a schedule. No schedule is defined now: the owner's recurring tasks are scheduled tasks of the claude.ai project that takes the requests.

Keep the portal upstream ID `holon` the same as the end of the dashboard callback that Access DCR allows.

The routine API does not say whether a session is still running, so the queue keeps at most one intake per project at a time.

The database holds every request and reply and cannot be recreated, so it stays protected.

A routine that belongs to a project cannot be started with text through the public fire API. It always answers `403 this project is paused`. Treat that as a limit of the platform. Wake the intake with an empty body, and let it take the queued rows. After a tool is added to an upstream MCP server, the portal keeps its old tool list until the server is synced. The sync is `POST .../mcp/servers/<id>/sync`.
