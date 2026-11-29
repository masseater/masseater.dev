# @masseater.dev/cloudflare-account

This workspace holds the Cloudflare settings that apply to a whole zone or account, such as WAF rules, log storage and read-only tokens.

This repository owns the masseater.dev zone. The Logpush settings apply to every Worker in the account.

It also holds `./app-name`, which every app's stack uses to check that each Cloudflare resource starts with the app name.

`./public-site-bucket` creates an R2 bucket that a public site serves on its own hosts, with the Worker tag that declares it public to exposure-check. Put the returned `tags` on a Worker in the same stack that binds the bucket.
