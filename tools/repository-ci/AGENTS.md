# @masseater.dev/repository-ci

Vite+ tasks that the `deploy`, `daily` and `task` workflows use for the set of stacks to deploy, their production deploys, the workspaces that define a daily task, the files such a task keeps between runs and the settings of a dispatched task.

A hung deploy holds the `deploy` concurrency group, so every run behind it waits and only the newest pending run deploys. Keep each stage bounded: every job in `deploy.yml` has a `timeout-minutes` of about twice the longest duration measured on main, and `deploy-production` stops a stack after 20 minutes. A stopped command gets `SIGKILL` 10 seconds after `SIGTERM`. A stack that is still running after 15 minutes writes the process tree and open sockets to the job log and to the `deploy-hang` artifact, and sends `SIGUSR2` to its Node processes, which run with `--report-on-signal --report-exclude-env` and write their diagnostic reports to the same artifact. When a job ends by its timeout, raise its limit only after reading that artifact.

The `daily` workflow uploads `.persist` as a single zstd-compressed tar because `actions/upload-artifact` failed with `Maximum call stack size exceeded` on a `.persist` of 200,000 files.

`deploy-production` applies one stack per matrix entry without fail-fast, because `vp run -r` starts no remaining stack after one fails. Cancelling a hung deploy job needs the owner's go, since the auto-mode classifier denies it, and the runner takes about 5 minutes to give up after the cancel. A cancelled `deploy / plan` job is usually a pending run that a newer one replaced, not a killed deploy.
