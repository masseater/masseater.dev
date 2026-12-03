import { runWorkersAi } from "@r_masseater/masseater-utils/workers-tracing/workers-ai";
import { Effect, Option, Result, Schema } from "effect";

import { acceptedBody } from "#/shared/lib/accepted-body.ts";
import { BatchStore } from "#/shared/lib/batch-store.ts";
import { STATUS, status } from "#/shared/lib/responses.ts";

const CALLER = "telemetry-sink.decisions";

const DecisionBody = Schema.fromJsonString(Schema.Record(Schema.String, Schema.Unknown));

const decodeBody = Schema.decodeUnknownOption(DecisionBody);

const answered = (code: number, body: unknown): Response => Response.json(body, { status: code });

const failed = (cause: unknown): Effect.Effect<Response> =>
  Effect.logWarning("telemetry.decision_failed", cause).pipe(
    Effect.as(
      answered(STATUS.badGateway, {
        success: false,
        errors: [{ message: "decision model failed" }],
      }),
    ),
  );

export const relayDecision = Effect.fn("relayDecisions.relayDecision")(function* relayDecision(
  request: Request,
  model: string,
) {
  const accepted = yield* acceptedBody(request);
  if (Result.isFailure(accepted)) {
    return accepted.failure;
  }
  const decoded = decodeBody(new TextDecoder().decode(accepted.success));
  if (Option.isNone(decoded)) {
    return status(STATUS.badRequest);
  }
  const { AI } = yield* BatchStore;
  return yield* runWorkersAi({
    operation: "decision",
    model,
    caller: CALLER,
    call: (options) => AI.run(model, decoded.value, options),
  }).pipe(
    Effect.map((result) => answered(STATUS.ok, { success: true, result })),
    Effect.catch(failed),
  );
});
