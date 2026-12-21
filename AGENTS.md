# masseater.dev

Follow `mstyle`, a skill in the `mstyle` plugin of [masseater/agent-plugins](github:masseater/agent-plugins) that says which skills to load in each situation. The project settings of Claude Code enable that plugin and `mstyle-principles`, and `vp install` puts the other skills in `.agents/skills/`.

Each workspace has its own AGENTS.md describing it and the rules that apply only there. Read it before changing that workspace.

## Tech stack

The base stack is TypeScript 7, Effect, Alchemy and Cloudflare.

## Commands

- `vp run verify` runs every check in this repository except the tests. The pre-push hook and the stop hook run it.
- `vp run ci` runs verify and every test. The `verify` workflow runs it on each push to main; tests do not run before a push.
- To run one test, run `vp test run <file>` in that package's directory.
- After a change, run `vp test run --since-last-run` at the repository root to run only the tests the change affects.

## Rules

- Refer to the owner's email address through the reusable Access policy `OwnerPolicy`.
- Every workspace that runs Vitest lists `lapse()` from `@r_masseater/workers-otel/lapse` in its `plugins`.
- Put a site's resources next to the app's stack. Put parts that affect a whole zone or account in the Cloudflare account stack.
- Keep `effecttsgo/missing-pipeable-signature` off for `**/*.{ts,tsx}` and do not add suppressions for it, because it reports every exported Effect UI component. Check it again when Effect-TS/tsgo answers the owner's question about it.
