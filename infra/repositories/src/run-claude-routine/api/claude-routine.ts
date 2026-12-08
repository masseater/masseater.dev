import { runner } from "@r_masseater/masseater-utils/workers-tracing/effect";
import { WorkerEntrypoint } from "cloudflare:workers";
import { Layer, Logger, Option } from "effect";
import { FetchHttpClient } from "effect/http";

import type { AppStoreEnv } from "#/api/index.ts";
import { fireRoutine, registerRoutine } from "#/run-claude-routine/model/index.ts";
import type { ClaudeRoutineRpc, FireOutcome } from "#/run-claude-routine/model/index.ts";

const logger = Logger.layer([Logger.withLeveledConsole(Logger.formatStructured)]);

const services = Layer.mergeAll(logger, FetchHttpClient.layer);

export class ClaudeRoutine extends WorkerEntrypoint<AppStoreEnv> implements ClaudeRoutineRpc {
  public register(routine: unknown): Promise<boolean> {
    return runner(services)(registerRoutine({ env: this.env, routine }));
  }

  public fire(project?: string): Promise<FireOutcome> {
    return runner(services)(fireRoutine(this.env, Option.fromNullishOr(project)));
  }
}
