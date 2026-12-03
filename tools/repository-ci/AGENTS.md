# @masseater.dev/repository-ci

Vite+ tasks that the hourly cache job and main's verify job use to handle Issues for failed deploys, the set of stacks to deploy and their production deploys, and the zenn branch.

A hung deploy holds the `deploy` concurrency group, so every run behind it waits and only the newest pending run deploys. Keep each stage bounded: every job in `deploy.yml` has a `timeout-minutes` of about twice the longest duration measured on main over 24 runs on 2026-11-28 (production 7.1 minutes, bootstrap 6.9, tailnet 3.8, github 3.9, broker 2.2, zone 2.0), and `deploy-production` stops a stack after 10 minutes. A stopped command gets `SIGKILL` 10 seconds after `SIGTERM` (`forceKillAfter` in `@r_masseater/masseater-utils/github-workflow` 0.1.1; before it, Effect waited for the exit without limit, which held production for 35 minutes). A stack that is still running after 7 minutes writes the process tree and open sockets to the job log and to the `deploy-hang` artifact. When a job ends by its timeout, raise its limit only after reading that artifact.

The `daily` workflow uploads `.persist` as a single tar because `actions/upload-artifact` failed with `Maximum call stack size exceeded` on the 200,000 files of miku's `.persist` (2026-11-30).

`deploy-production` applies one stack per matrix entry without fail-fast, because `vp run -r` starts no remaining stack after one fails. Cancelling a hung deploy job needs the owner's go, since the auto-mode classifier denies it, and the runner takes about 5 minutes to give up after the cancel. A cancelled `deploy / plan` job is usually a pending run that a newer one replaced, not a killed deploy.
