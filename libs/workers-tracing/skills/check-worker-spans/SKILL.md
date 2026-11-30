---
name: check-worker-spans
description: >
  Use when CI or a person must check that a deployed Cloudflare Worker still records the spans it
  should: the workers-traces command, its flags, the Cloudflare API token it needs, and how to make
  it wait for spans that arrive late.
metadata:
  type: core
  library: "@r_masseater/workers-tracing"
  library_version: 0.9.0
sources:
  - bin/**
  - src/**
  - README.md
---

# check-worker-spans

A deploy can lose spans without failing: a middleware is dropped, a Worker is rebound, tracing is switched off. `workers-traces` reads the spans of a deployed Worker back and exits with an error when one you expect is missing, so the deploy fails instead of the loss going unseen.

## Setup

```sh
vp add -D @r_masseater/workers-tracing @r_masseater/masseater-utils effect @distilled.cloud/cloudflare @effect/platform-node
```

The command needs a Cloudflare API token that can read Workers Observability, in `CLOUDFLARE_API_TOKEN`. The spans come from the sink Worker that `traceSink()` of `@r_masseater/masseater-utils/workers-tracing` deploys; its `trace-workers` skill covers recording the spans.

## Check a deploy

```sh
workers-traces --request https://app.example.com/ --expect "GET /" --expect invite.load --wait 60
```

`--request` sends one GET and looks only at the trace it starts, so other traffic cannot satisfy the check. `--wait` keeps retrying until every expected span arrives, because the sink receives spans a little after the request ends.

| Flag        | Default                                            | Meaning                                               |
| ----------- | -------------------------------------------------- | ----------------------------------------------------- |
| `--account` | `CLOUDFLARE_ACCOUNT_ID`                            | Cloudflare account ID                                 |
| `--sink`    | `WORKERS_TRACES_SINK`, else `workers-tracing-sink` | The traceSink Worker name                             |
| `--service` | all                                                | Show only this Worker's spans                         |
| `--minutes` | `15`                                               | How far back to look                                  |
| `--limit`   | `500`                                              | Most spans to read                                    |
| `--request` | none                                               | Send a GET first and look only at the trace it starts |
| `--expect`  | none                                               | Span name that must be present; repeatable            |
| `--wait`    | `0`                                                | Seconds to retry until every expected span arrives    |

## Common mistakes

- Expecting spans on the Workers Free plan. Traces are not kept there, so the check never passes.
- Using `--expect` without `--request`. Any older trace in the last `--minutes` can then satisfy it.
- Leaving `--wait` at 0 in CI. The first read often runs before the spans arrive.
