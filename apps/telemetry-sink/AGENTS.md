# telemetry-sink

This workspace is `telemetry.masseater.dev`. The `telemetry` hook of the mstyle plugin in masseater/agent-plugins sends one zstd-compressed JSON batch per turn of a Claude Code session, holding only traces (the paths that tools touched, the skills read and offered, the hooks that fired) and never the content, and this Worker keeps it in R2. The Worker only writes. Reading goes through R2 itself with the owner's Cloudflare access, never through this endpoint, so a leaked key can only add data.

It also takes OTLP/HTTP JSON at `POST /v1/traces`, `POST /v1/logs` and `POST /v1/metrics`: desktop-shell forwards traces and logs from every desktop app, and the libraries send their usage counts as metrics.

- Every route except the OTLP ones needs `Authorization: Bearer <key>`. The desktop apps are released from this public repository, so a key built into them would be public; the OTLP routes therefore take no key, under one rate limit shared by every caller (`LIMITS.otlpPerMinute`) that keeps the worst case within the R2 writes the Workers Paid plan includes. The Worker holds only the SHA-256 of the key in `src/config/admitted-digest.ts`, so the key itself is never in the repository. The owner's cloud environment adds the key to requests for this host as a Network secret, so sessions never hold it; elsewhere a client passes it as `AGENT_TELEMETRY_API_KEY`. To rotate it, generate a new key, write its SHA-256 there and update the environment.
- The endpoint is not behind Cloudflare Access, because the root rules forbid letting hooks in with service tokens. The key is the only gate for batches, and it only lets a caller write.
- Batches name the owner's private repositories and files. Never add a route that reads them back, and never make the bucket public.
- Stay within the Workers Paid included usage: one R2 write per turn, one write per desktop app and signal per minute, a rate limit per caller and expiry after `LIMITS.retentionDays`.
