# work-metrics

This workspace reads how work flows from the records that GitHub, Cloudflare and git already keep. It adds no store and no receiver of its own; telemetry it reads comes from files that an OpenTelemetry Collector wrote.

The results name private repositories, Workers and databases. Write them only to private places such as the project's files, never to this public repository or its CI logs and artifacts.

Run these by hand. `--help` says what each one reads and prints.

```sh
work-metrics ci --repo <owner/name> --workflow <file> --days <n> --out <dir>
work-metrics spans --dir <dir>
work-metrics pull-requests --repo <owner/name> --days <n> --out <dir>
work-metrics translations --repo <owner/name> --days <n> --out <dir>
work-metrics cloudflare --days <n> --out <dir>
work-metrics claude --dir <dir> --out <dir>
work-metrics lint --dir <dir>
```
