# @masseater.dev/cloudflare-account

This workspace holds the Cloudflare settings that apply to a whole zone or account, such as WAF rules, log storage and read-only tokens.

This repository owns the masseater.dev zone. The Logpush settings apply to every Worker in the account.

Put the `tags` that `./public-site-bucket` returns on a Worker in the same stack that binds the bucket.
