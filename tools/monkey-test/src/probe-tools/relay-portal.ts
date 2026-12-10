import { Array as Arr, Effect, FileSystem, Option, Schema, pipe } from "effect";

import type { Finding } from "#/finding/index.ts";
import { findingOfCall } from "#/probe-tools/outcome.ts";
import {
  CallsJson,
  PortalToolsJson,
  ReportedJson,
  outcomeOfReported,
  portalCallsOf,
} from "#/probe-tools/portal-calls.ts";

const taggedError = Schema.TaggedError;

class OutcomesDoNotMatch extends taggedError<
  OutcomesDoNotMatch,
  { readonly brand: unique symbol }
>()("OutcomesDoNotMatch", { planned: Schema.Finite, reported: Schema.Finite }) {}

/** @hime5 monkey-test.relay-portal.portal */
const PORTAL = "portal";

/** @hime5 monkey-test.relay-portal.relay */
export type Relay = Readonly<{
  toolsFile: string;
  servers: readonly string[];
  seed: number;
}>;

const callsOf = Effect.fn("monkey.portal.read")(function* callsOf(input: Relay) {
  const fs = yield* FileSystem.FileSystem;
  const tools = yield* fs
    .readFileString(input.toolsFile)
    .pipe(Effect.flatMap(Schema.decodeEffect(PortalToolsJson)));
  return yield* portalCallsOf({ tools, servers: input.servers, seed: input.seed });
});

const planned = Effect.fn("monkey.portal.plan")(function* planned(input: Relay) {
  const calls = yield* callsOf(input);
  return yield* Schema.encodeEffect(CallsJson)(calls);
});

const judged = Effect.fn("monkey.portal.judge")(function* judged(
  input: Relay & Readonly<{ outcomesFile: string }>,
) {
  const fs = yield* FileSystem.FileSystem;
  const calls = yield* callsOf(input);
  const reported = yield* fs
    .readFileString(input.outcomesFile)
    .pipe(Effect.flatMap(Schema.decodeEffect(ReportedJson)));
  yield* Effect.filterOrFail(
    Effect.succeed(reported),
    (found) => found.length === calls.length,
    (found) => OutcomesDoNotMatch.make({ planned: calls.length, reported: found.length }),
  );
  return pipe(
    Arr.zip(calls, reported),
    Arr.flatMap(([call, outcome]): readonly Finding[] =>
      Option.toArray(
        findingOfCall({
          host: PORTAL,
          tool: call.tool,
          label: call.label,
          outcome: outcomeOfReported(outcome),
        }),
      ),
    ),
  );
});

/** @internal */
export const planPortalCalls = planned;

/** @internal */
export const judgePortalCalls = judged;
