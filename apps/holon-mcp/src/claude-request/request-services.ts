import type { McpServer } from "@modelcontextprotocol/server";
import { Effect } from "effect";

import { RequestsDb, requestsDbOf } from "./claude-requests.ts";
import { RoutineService } from "./claude-routine.ts";
import type { RoutineBroker } from "./claude-routine.ts";

/** @hime5 holon-mcp.request-services.request-bindings */
export type RequestBindings = Readonly<{
  CLAUDE_REQUESTS: D1Database;
  CLAUDE_ROUTINE: RoutineBroker;
}>;

/** @hime5 holon-mcp.request-services.register */
export type Register = (server: McpServer) => McpServer;

/** @hime5 holon-mcp.request-services.services */
export type Services = RequestsDb | RoutineService;

/** @hime5 holon-mcp.request-services.provide */
export type Provide = <Value, Failure>(
  effect: Effect.Effect<Value, Failure, Services>,
) => Effect.Effect<Value, Failure>;

export const requestsOf = <Requests extends readonly unknown[]>(
  requests: Requests,
): Readonly<{ requests: Requests }> => ({ requests });

export const provideRequests =
  (bindings: RequestBindings) =>
  <Value, Failure>(
    effect: Effect.Effect<Value, Failure, Services>,
  ): Effect.Effect<Value, Failure> =>
    effect.pipe(
      Effect.provideService(RequestsDb, requestsDbOf(bindings.CLAUDE_REQUESTS)),
      Effect.provideService(RoutineService, bindings.CLAUDE_ROUTINE),
    );
