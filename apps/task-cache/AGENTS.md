# task-cache

This workspace is `task-cache.masseater.dev`. It serves the Vite Task remote cache, so that CI and cloud sessions share the results of `vp run`.

- Only a GitHub Actions run on the main branch of one of the owner's repositories can store. The namespace in the URL is the repository name.
- The client reads without a token, so a namespace is readable only while its repository is public.
- `src/config/limits.ts` holds the caps on stores and counted object reads per day. Set them so that, with each cap used on all 30 days of a billing month, the R2 operations and D1 rows written of the whole account cost at most about $3 beyond the plan's included usage, at the prices on the R2 and D1 pricing pages. A store is at most 1 Class A operation and about 5 D1 rows written, and a counted object read is 1 Class B operation, with one D1 row written for each spend, whatever its count. The account is shared with other apps, so read its usage of the billing period from `billable-usage` before changing a cap.
- Workers requests and CPU time are not bounded by these caps: every request, even one that is refused, costs about 20 ms of CPU time.
