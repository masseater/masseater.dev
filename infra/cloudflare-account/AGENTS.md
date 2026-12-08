# @masseater.dev/cloudflare-account

This workspace holds the Cloudflare settings that apply to a whole zone or account, such as WAF rules, log storage and read-only tokens.

This repository owns the masseater.dev zone. The Logpush settings apply to every Worker in the account.

`masseater-dev-agent-credentials` is the one R2 bucket that the owner's cloud environment can read: its Cloudflare token is `WorkersAiCaller`, which reads only this bucket besides Workers AI. The bucket holds the Workers AI token and the client id and secret of the MCP service token, which the watashi hook of a cloud session reads at run time. Never add a value here that the cloud environment must not hold, and never widen the token's read beyond this bucket.
