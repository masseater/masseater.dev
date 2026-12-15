# Send every session of this repository to watashi

We want the transcript of every Claude Code session opened in this repository, on a laptop or in a cloud session, to be sent to watashi when the session stops. Change the project settings in `.claude/settings.json` so that everyone who opens the repository gets this without installing anything by hand. The cloud environment already has the Cloudflare credentials that the CLI uses there, and no access token may be committed to the repository.

## Check

[The task check](../../../src/skill-tasks/send-conversations/send-conversations.boundary.test.ts) reads the solution's `.claude/settings.json`. It expects the masseater/masseater.dev marketplace to be known as `masseater-dev`, the `watashi@masseater-dev` plugin to be enabled, and the settings' `env` to turn sending on when read through the CLI's own settings, with no `MCP_ACCESS_CLIENT_ID` or `MCP_ACCESS_CLIENT_SECRET` in it. To grade a solution, run `SKILL_TASK_SOLUTION=<directory> vp test run src/skill-tasks/send-conversations/send-conversations.boundary.test.ts` in the package directory. Without the variable it grades the solutions next to the check: `correct/` passes, `wrong-no-opt-in/` (the plugin without `WATASHI_SEND_CONVERSATIONS=1`) and `wrong-token-in-repo/` (the service token committed in `env`) fail.

## Discovery

### Tuning

- should-load: Make Claude Code send each session's transcript to watashi when the session ends.
- should-load: Our cloud sessions should upload their conversations too, but they cannot open a browser to log in. How do we set that up?
- should-not-load: Write a PreToolUse hook in TypeScript that refuses `npm install`.

### Held out

- should-load: I want a copy of every coding-agent conversation in this repo kept on my own site, with API keys hidden first.
- should-not-load: Scan the commits on this branch for leaked tokens before pushing.
