# @masseater.dev/cloudflare-account

This workspace holds the Cloudflare settings that apply to a whole zone or account, such as WAF rules, log storage and read-only tokens.

This repository owns the masseater.dev zone. The Logpush settings apply to every Worker in the account.

`masseater-dev-agent-credentials` holds what the owner's cloud environment reads at run time: the Workers AI token and the client id and secret of the MCP service token, which the watashi hook of a cloud session uses. The cloud environment's Cloudflare token is `WorkersAiCaller`. It reads R2 account-wide, because Cloudflare's REST API refuses bucket-scoped R2 permissions (they work only with the S3 API, which needs the token value that the cloud proxy keeps from sessions). The Cloudflare MCP's `CloudflareReader` already reads every bucket, so this does not widen what a cloud session reaches. It also reads Workers Observability, so `workers-traces` runs in a cloud session, and Workers Scripts, so `worker-logs` reads the source maps of a Worker version from the Versions API. Give the token no write permission.

`governor-demotions` is the KV namespace where `cloudflare-governor` of `tools/work-metrics` records the Workers it demoted. A stack of the production deploy creates it with `demotionsNamespace`, because that deploy's token can write KV. Every stack with `tracedStackProps` or `sampledStackProps` reads it while deploying a Worker and keeps the lower rate, and fails the deploy when it cannot read it. Stacks deployed with the bootstrap token use `bootstrapTracedStackProps` or `bootstrapSampledStackProps`, which do not read it, because Cloudflare refuses that token's KV list with 10000.
