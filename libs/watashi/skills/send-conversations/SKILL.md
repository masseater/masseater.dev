---
name: send-conversations
description: >
  Use when sending Claude Code transcripts to watashi (watashi.masseater.dev) with the
  @r_masseater/watashi CLI or its Claude Code plugin: login, the Access service token for cloud sessions, the Stop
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
3. Sign in once with `npx @r_masseater/watashi login`. A machine with a browser does this. watashi sits behind Cloudflare Access, and the login is its Managed OAuth.

## Send every session of a repository

To have everyone who opens a repository send their sessions without installing anything by hand, put the marketplace, the plugin and the opt-in in the repository's `.claude/settings.json`:

```json
{
  "env": { "WATASHI_SEND_CONVERSATIONS": "1" },
  "extraKnownMarketplaces": {
    "masseater-dev": { "source": { "source": "github", "repo": "masseater/masseater.dev" } }
  },
  "enabledPlugins": { "watashi@masseater-dev": true }
}
```

Each person still signs in once with `login` on a machine with a browser; cloud sessions use the service token below.

## Cloud sessions

A cloud session has no browser, so it cannot run `login`. Without `MCP_ACCESS_CLIENT_ID`, `MCP_ACCESS_CLIENT_SECRET` and a login, the CLI reads the agent service token from the `masseater-dev-agent-credentials` R2 bucket through the Cloudflare API with `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`, which the owner's cloud environment already has. It sends the token as `CF-Access-Client-Id` and `CF-Access-Client-Secret` instead of the login.

## Commands

| Command                                                                                | Does                                                       |
| -------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| `login`, `logout`                                                                      | Signs in to watashi in the browser, or signs out           |
| `conversation push --kind claude-code --session <id> [--cwd <dir>] <transcript.jsonl>` | Masks and sends one transcript                             |
| `mask`                                                                                 | Prints stdin with secrets masked, without sending anything |
| `hook stop`                                                                            | What the plugin's Stop hook runs                           |

`WATASHI_URL` points the CLI at another watashi, and `WATASHI_HOME` moves its local state.

## Common mistakes

Keep the service token out of repositories and transcripts. The cloud environment needs no `MCP_ACCESS_*` variables.
The hook sends nothing until `WATASHI_SEND_CONVERSATIONS=1` is set.

This skill describes [`src/app`](../../src), [`hooks`](../../hooks), [`.claude-plugin`](../../.claude-plugin) and [`README.md`](../../README.md).
