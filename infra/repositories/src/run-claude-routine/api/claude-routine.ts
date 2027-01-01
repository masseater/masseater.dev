import type { ClaudeRoutineRpc } from "@masseater.dev/portal-protocol";
import { runner } from "@r_masseater/workers-otel/workers-tracing/effect";
import { WorkerEntrypoint } from "cloudflare:workers";
import { Logger } from "effect";

import type { AppStoreEnv } from "#/api/index.ts";
import { registerRoutine, registeredAccounts } from "#/run-claude-routine/model/index.ts";

/** @hime5 repositories.claude-routine.logger */
const logger = Logger.layer([Logger.withLeveledConsole(Logger.formatStructured)]);

export class ClaudeRoutine extends WorkerEntrypoint<AppStoreEnv> implements ClaudeRoutineRpc {
  public register(routine: Parameters<ClaudeRoutineRpc["register"]>[0]): Promise<boolean> {
    return runner(logger)(registerRoutine({ env: this.env, routine }));
  }

  public accounts(): Promise<readonly string[]> {
    return runner(logger)(registeredAccounts(this.env));
  }
}
