---
name: send-conversations
description: >
  Use when sending Claude Code transcripts to watashi (watashi.masseater.dev) with the
  @r_masseater/watashi CLI or its Claude Code plugin: login, API tokens for cloud sessions, the Stop
  hook, conversation push, local secret masking with h56m and the WATASHI_* variables.
---

# send-conversations

The `watashi` CLI masks secrets in a Claude Code transcript with h56m on the local machine.
It then sends the transcript to watashi.
The Claude Code plugin `watashi` runs `watashi hook stop` when a session stops.

## Requirements

The CLI needs Node.js 26 or later.
When h56m cannot load or a finding survives masking, the CLI refuses to send, so no unmasked text leaves the machine.

## Send every session automatically

1. Install the plugin from the masseater/masseater.dev marketplace.

   ```sh
   /plugin marketplace add masseater/masseater.dev
   /plugin install watashi@masseater-dev
   ```

2. Set `WATASHI_SEND_CONVERSATIONS=1`. The hook sends nothing without it.
3. Sign in once with `npx @r_masseater/watashi login`. A machine with a browser does this. The first push issues a `conversation:write` token with that login and keeps it, because pushes go to the intake host `watashi-intake.masseater.dev`, which sits outside Cloudflare Access and takes only these tokens.

## Cloud sessions

A cloud session has no browser, so it cannot run `login`. On a machine that is signed in, issue a long-lived token and set it as `WATASHI_TOKEN` in the cloud environment.

```sh
npx @r_masseater/watashi token issue --scope conversation:write --label cloud
```

`token list` shows the tokens and `token revoke <id>` removes one. The scopes are `conversation:write` and `memory:write`.

## Commands

| Command                                                                                | Does                                                       |
| -------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| `login`, `logout`                                                                      | Signs in to watashi in the browser, or signs out           |
| `conversation push --kind claude-code --session <id> [--cwd <dir>] <transcript.jsonl>` | Masks and sends one transcript                             |
| `mask`                                                                                 | Prints stdin with secrets masked, without sending anything |
| `hook stop`                                                                            | What the plugin's Stop hook runs                           |

`WATASHI_URL` points the CLI at another watashi, `WATASHI_INTAKE_URL` at another intake host, and `WATASHI_HOME` moves its local state.

## Common mistakes

Keep the token in the environment's secrets, never in a repository or a transcript.
The hook sends nothing until `WATASHI_SEND_CONVERSATIONS=1` is set.

This skill describes [`src/app`](../../src/app), [`hooks`](../../hooks), [`.claude-plugin`](../../.claude-plugin) and [`README.md`](../../README.md).
