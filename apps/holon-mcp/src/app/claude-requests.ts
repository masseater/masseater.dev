import type {
  ClaudeRequest,
  ClaudeRequestsRpc,
} from "@masseater.dev/exposure-protocol/claude-requests";
import { runner } from "@r_masseater/masseater-utils/workers-tracing/effect";
import { WorkerEntrypoint } from "cloudflare:workers";
import { Effect, Logger, Option } from "effect";

import { provideRequests } from "#/entities/claude-request/index.ts";
import type { Woken } from "#/entities/claude-request/index.ts";
import { sendRequest } from "#/features/request-claude/index.ts";

const runLogged = runner(Logger.layer([Logger.withLeveledConsole(Logger.formatStructured)]));

export class ClaudeRequests extends WorkerEntrypoint implements ClaudeRequestsRpc {
  public send(request: ClaudeRequest): Promise<Readonly<{ id: number; woke: Woken }>> {
    return runLogged(
      sendRequest({
        ...request,
        project: Option.none(),
        scheduleId: Option.none(),
        slot: Option.none(),
      }).pipe(
        Effect.orDie,
        provideRequests(this.env),
        Effect.annotateLogs({ entrypoint: this.ctx.props }),
      ),
    );
  }
}
