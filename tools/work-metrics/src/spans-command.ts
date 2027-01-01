import { Command } from "effect/cli";

import { dirsFlag, outFlag, topFlag } from "./flags.ts";
import { reportSpans } from "./span-report.ts";

/**
 * @hime5 work-metrics.spans-command.spans-command
 * @internal
 */
export const spansCommand = Command.make(
  "spans",
  { dir: dirsFlag, out: outFlag, top: topFlag },
  ({ dir, out, top }) => reportSpans({ dir, out, top, title: "Time per span" }),
).pipe(
  Command.withDescription(
    "Prints the time per span of directories that hold traces.jsonl or ci.jsonl, and the time per function when they hold profiles.jsonl",
  ),
);
