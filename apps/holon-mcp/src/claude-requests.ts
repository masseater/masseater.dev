import type { ClaudeRequestsRpc } from "@masseater.dev/exposure-protocol/claude-requests";
import { runner } from "@r_masseater/workers-otel/workers-tracing/effect";
import { WorkerEntrypoint } from "cloudflare:workers";
import { Effect, Logger, Option } from "effect";

import { provideRequests } from "#/claude-request/index.ts";
import type { Woken } from "#/claude-request/index.ts";
import { sendRequest } from "#/request-claude/index.ts";

type ClaudeRequest = Parameters<ClaudeRequestsRpc["send"]>[0];

const runLogged = runner(Logger.layer([Logger.withLeveledConsole(Logger.formatStructured)]));

export class ClaudeRequests extends WorkerEntrypoint implements ClaudeRequestsRpc {
  public send(request: ClaudeRequest): Promise<Readonly<{ id: number; woke: Woken }>> {
    return runLogged(
      sendRequest({
        ...request,
        declared: Option.none(),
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
