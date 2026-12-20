# work-metrics

This workspace reads how work flows from the records that GitHub, Cloudflare and git already keep. It adds no store and no receiver of its own; telemetry it reads comes from files that an OpenTelemetry Collector wrote.

The results name private repositories, Workers and databases. Write them only to private places such as the project's files, never to this public repository or its CI logs and artifacts.

`work-metrics ci --repo <owner/name> --days <n> --out <dir>` downloads the `ci.jsonl` artifact of each recent run of `verify.yml`, or of the workflow that `--workflow <file>` names, and prints the time per span, by kind: queued, job, step, composite action, vp task. `work-metrics spans --dir <dir>...` prints the same table for any directory that holds `traces.jsonl` or `ci.jsonl` from an OpenTelemetry Collector: a CI job's telemetry artifact, a local hook run or a desktop app's log folder. When the directory also holds `profiles.jsonl`, it adds the time per function under each span: the CPU profile samples taken while that span was the innermost open one, charged to the function at the top of the stack.

`work-metrics translations --repo <owner/name> --days <n> --out <dir>` lists the hand fixes made to PLaMo translations over the last days.

`work-metrics pull-requests --repo <owner/name> --days <n> --out <dir>` splits the time from opening each pull request to merging it into queue waits, CI, reruns and removals from the merge queue. `work-metrics cloudflare --days <n> --out <dir>` prints the usage per resource and meter of the Cloudflare account. `work-metrics claude --dir <dir> --out <dir>` reads the telemetry that Claude Code sessions export and prints the tokens, cost and failed tool calls per session.

`work-metrics lint --dir <dir>` prints the time and diagnostics per lint rule from the spans that lint-bench in [masseater/ecosystems](github:masseater/ecosystems) sends to a collector.
