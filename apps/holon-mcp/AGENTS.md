# holon-mcp

This workspace is the MCP server `holon.masseater.dev/mcp`. It runs the owner's scheduled tasks: the schedules are defined in `src/shared/config/schedules.ts`, a cron every minute queues each due slot, and `list_schedules` shows them with their next and last runs. Each prompt is built with `promptOf` from five parts, following the `scheduled-task-prompt` skill.

Keep the portal upstream ID `holon` the same as the end of the dashboard callback that Access DCR allows.

Until the request queue moves here, the queue and its database stay in the sundries Worker. The dispatch and `list_schedules` reach them through its `ScheduleQueue` entrypoint, and the `ClaudeRequests` entrypoint here forwards to it.
