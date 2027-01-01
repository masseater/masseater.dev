# @r_masseater/watashi

The command-line client of [watashi](https://watashi.masseater.dev). watashi is
the owner's personal data service.

A Stop hook sends Claude Code transcripts to
it. Secrets are masked on the local machine first, with
[h56m](https://www.npmjs.com/package/@r_masseater/h56m). The client also signs
in through Cloudflare Access.

It needs Node.js 26 or later.

## Core Concepts

- **watashi**: the owner's personal data service that this client talks to.
- **Transcript push**: sending a Claude Code conversation, only when `WATASHI_SEND_CONVERSATIONS=1`.
- **Masking**: secrets are replaced on the local machine before anything is sent.

## Agent skills

The package ships agent skills in `skills/`. Add `permissions: { "@r_masseater/watashi": { skills: true } }` to `pnpm-workspace.yaml` and `vp install` links them into the skill directories of your agents.

## As a Claude Code plugin

The package is also the Claude Code plugin `watashi` in the
[masseater/masseater.dev](https://github.com/masseater/masseater.dev) marketplace.

```sh
/plugin marketplace add masseater/masseater.dev
/plugin install watashi@masseater-dev
```

The hook sends nothing unless `WATASHI_SEND_CONVERSATIONS=1` is set.

## As a command

```sh
npx @r_masseater/watashi login
npx @r_masseater/watashi conversation push --kind claude-code --session <id> <transcript.jsonl>
npx @r_masseater/watashi mask < transcript.jsonl
```

A cloud session has no browser. There, set `MCP_ACCESS_CLIENT_ID` and
`MCP_ACCESS_CLIENT_SECRET` to an Access service token that watashi admits.
Without them and without a login, the CLI reads that service token from the
`masseater-dev-agent-credentials-japan` R2 bucket with `CLOUDFLARE_API_TOKEN` and
`CLOUDFLARE_ACCOUNT_ID`.

## License

[MIT](LICENSE)

## Skills

<!-- skills:generated -->

| Command                       | When to use                                                                                                                                                                                                                                                                                | Skill it runs |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------- |
| `/watashi:send-conversations` | Use when sending Claude Code transcripts to watashi (watashi.masseater.dev) with the @r_masseater/watashi CLI or its Claude Code plugin: login, the Access service token for cloud sessions, the Stop hook, conversation push, local secret masking with h56m and the WATASHI_* variables. |               |

<!-- /skills:generated -->
