import { failedAt } from "@masseater.dev/mcp-tool-call";
import { Effect } from "effect";

type UpstreamFailed = ReturnType<ReturnType<typeof failedAt>>;

export const brokerFailed = failedAt("credential broker");

export const brokerResponse = (
  call: () => Promise<Response>,
): Effect.Effect<Response, UpstreamFailed> =>
  Effect.tryPromise({ try: call, catch: brokerFailed }).pipe(
    Effect.filterOrFail(
      (response) => response.ok,
      (response) => brokerFailed(new Error(`HTTP ${String(response.status)}`)),
    ),
  );
