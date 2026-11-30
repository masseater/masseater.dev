import type {
  Dispatched,
  QueuedRun,
  QueuedSlot,
} from "@masseater.dev/exposure-protocol/claude-requests";
import { createMcpHandler } from "@modelcontextprotocol/server";
import { Array as Arr, Effect, Option, Record as Rec, Schema, String as Str, pipe } from "effect";

import type { ScheduleBindings } from "#/features/run-schedules/index.ts";

import { registerTools } from "./tools.ts";

export const queue: { slots: QueuedSlot[]; runs: QueuedRun[] } = { slots: [], runs: [] };

export const resetQueue = (): void => {
  queue.slots = [];
  queue.runs = [];
};

const NONE_WOKEN: Dispatched = { queued: 0, woken: [] };

export const bindings: ScheduleBindings = {
  SCHEDULE_QUEUE: {
    enqueue: (slots) => {
      queue.slots.push(...slots);
      return Promise.resolve({ ...NONE_WOKEN, queued: slots.length });
    },
    lastRuns: () => Promise.resolve(queue.runs),
    runs: (scheduleId) =>
      Promise.resolve(
        pipe(
          queue.runs,
          Arr.filter((run) => run.scheduleId === scheduleId),
        ),
      ),
  },
};

const DATA_LINE = /^data: (?<json>.+)$/mu;

const CallResult = Schema.Struct({
  content: Schema.Array(Schema.Struct({ type: Schema.String, text: Schema.String })),
  isError: Schema.optionalKey(Schema.Boolean),
});

const decodeResult = Schema.decodeEffect(
  Schema.fromJsonString(Schema.Struct({ result: CallResult })),
);

const decodeJson = Schema.decodeEffect(Schema.fromJsonString(Schema.Unknown));

const encodeJson = Schema.encodeEffect(Schema.fromJsonString(Schema.Unknown));

const payloadOf = (text: string): string =>
  pipe(
    text,
    Str.match(DATA_LINE),
    Option.flatMap(({ groups }) => Option.fromNullishOr(groups)),
    Option.flatMap(Rec.get("json")),
    Option.getOrElse(() => text),
  );

export const toolValue = (name: string): Effect.Effect<unknown> =>
  Effect.gen(function* calledTool() {
    const body = yield* encodeJson({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name, arguments: {} },
    });
    const response = yield* Effect.promise(() =>
      createMcpHandler(() => registerTools(bindings)).fetch(
        new Request("https://holon.masseater.dev/mcp", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            accept: "application/json, text/event-stream",
          },
          body,
        }),
      ),
    );
    const text = yield* Effect.promise(() => response.text());
    const { result } = yield* decodeResult(payloadOf(text));
    const joined = pipe(
      result.content,
      Arr.map((item) => item.text),
      Arr.join("\n"),
    );
    return yield* decodeJson(joined);
  }).pipe(Effect.orDie);
