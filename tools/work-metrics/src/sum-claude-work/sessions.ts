import { logsInFile } from "@r_masseater/masseater-utils/vitest-otlp/collector-files";
import { Effect, Path } from "effect";

import { directoriesIn, readTelemetry } from "#/api/index.ts";
import { workOf } from "#/sum-claude-work/work.ts";

const readLogs = readTelemetry(logsInFile);

/** @internal */
export const sessionWork = Effect.fn("claudeWork.sessions")(function* sessionWork(root: string) {
  const path = yield* Path.Path;
  const sessions = yield* directoriesIn(root);
  return yield* Effect.forEach(
    sessions,
    ({ name, directory }) =>
      readLogs(path.join(directory, "logs.jsonl")).pipe(Effect.map(workOf(name))),
    { concurrency: 4 },
  );
});
