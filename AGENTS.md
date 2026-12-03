# masseater.dev

Follow `mstyle`, a skill in the `mstyle` plugin of [masseater/skills](github:masseater/skills) that says which skills to load in each situation. The project settings of Claude Code enable that plugin and `mstyle-principles`, and `vp install` puts the other skills in `.agents/skills/`.

Each workspace has its own AGENTS.md describing it and the rules that apply only there. Read it before changing that workspace.

## Tech stack

The base stack is TypeScript 7, Effect, Alchemy and Cloudflare.

## Commands

- `vp run verify` runs every check in this repository except the tests. The pre-push hook and the stop hook run it.
- `vp run ci` runs verify and every test. The `verify` workflow runs it on each push to main; tests do not run before a push.
- To run one test, run `vp test run <file>` in that package's directory.
- After a change, run `vp test run --since-last-run` at the repository root to run only the tests the change affects.

## Rules

- Build every check of the repository, such as lint rules and convention checks, into msch. Do not create checks anywhere else.
- Do not write private repository names in this repository or in [masseater/skills](github:masseater/skills). Refer to a private repository by its repository ID.
- Do not write the owner's email address in this repository. Refer to the reusable Access policy `OwnerPolicy` instead.
- Do not let requests through Cloudflare Access with service tokens or bypass policies. Agents get in with the owner's login through the credential broker.
- Put a site's resources next to the app's stack. Put parts that affect a whole zone or account in the Cloudflare account stack.
- Do not put copyrighted works such as songs or source footage in the repository. A workspace whose own AGENTS.md says it exists to quote other people's works is the exception.
- Every deviation from an upstream package is temporary. Put it only in the root `pnpm-workspace.yaml` (`overrides`, `patchedDependencies`, `packageExtensions`) or the root `Cargo.toml` (`[patch]`), and end its line with `# exit: <condition>` that msch-exits can check.
- Pay-as-you-go billing is expensive and hard to predict, AI above all. Keep all Cloudflare usage within what the Workers Paid plan includes. For any feature that adds pay-as-you-go usage, including AI, estimate and measure the cost before building it, after building it, before using it and after using it, and check that it stays within the Workers Paid included usage. If it exceeds the free or included usage and costs more than $0.10 a day, do not build it unless the owner says so.
- Keep `effecttsgo/missing-pipeable-signature` off for `**/*.{ts,tsx}` and do not add suppressions for it, because it reports every exported Effect UI component. Check it again when Effect-TS/tsgo answers the owner's question about it. (owner, 2026-11-29)
