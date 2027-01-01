import { runner } from "@r_masseater/workers-otel/workers-tracing/effect";
import { WorkerEntrypoint } from "cloudflare:workers";
import { Logger } from "effect";

import type { AppStoreEnv } from "#/api/index.ts";
import { registerRoutine, registerUsageToken } from "#/run-claude-routine/model/index.ts";
import type { ClaudeRoutineRpc } from "#/run-claude-routine/model/index.ts";

/** @hime5 repositories.claude-routine.logger */
const logger = Logger.layer([Logger.withLeveledConsole(Logger.formatStructured)]);

export class ClaudeRoutine extends WorkerEntrypoint<AppStoreEnv> implements ClaudeRoutineRpc {
  public register(routine: unknown): Promise<boolean> {
    return runner(logger)(registerRoutine({ env: this.env, routine }));
  }

  public registerUsageToken(registration: unknown): Promise<boolean> {
    return runner(logger)(registerUsageToken({ env: this.env, registration }));
  }
}
