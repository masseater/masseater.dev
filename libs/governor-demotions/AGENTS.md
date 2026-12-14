# @masseater.dev/governor-demotions

This workspace keeps the sampling rates that the governor of `tools/work-metrics` lowered, in the `governor-demotions` KV namespace that `infra/cloudflare-account` declares.

- The governor writes and deletes the records, and the providers of `tracedStackProps` and `sampledStackProps` read them, so that a deploy keeps the lowered rate.
- It is a library because tools and infra may both import only libraries.
