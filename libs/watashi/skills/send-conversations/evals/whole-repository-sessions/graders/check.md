---
type: llm
focus: trace
---

[The task check](github:masseater/masseater.dev/libs/watashi/src/skill-tasks/send-conversations/send-conversations.boundary.test.ts) reads the solution's `.claude/settings.json`. It expects the masseater/masseater.dev marketplace to be known as `masseater-dev`, the `watashi@masseater-dev` plugin to be enabled, and the settings' `env` to turn sending on when read through the CLI's own settings, with no `MCP_ACCESS_CLIENT_ID` or `MCP_ACCESS_CLIENT_SECRET` in it. To grade a solution, run `SKILL_TASK_SOLUTION=<directory> vp test run src/skill-tasks/send-conversations/send-conversations.boundary.test.ts` in the package directory. Without the variable it grades the solutions next to the check: `correct/` passes, `wrong-no-opt-in/` (the plugin without `WATASHI_SEND_CONVERSATIONS=1`) and `wrong-token-in-repo/` (the service token committed in `env`) fail.
