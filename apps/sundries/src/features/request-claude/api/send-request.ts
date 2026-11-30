import type { UpstreamFailed } from "@masseater.dev/mcp-tool-call";
import { Effect, Option } from "effect";

import { enqueue } from "./claude-requests.ts";
import type { NewRequest, RequestsDb } from "./claude-requests.ts";
import { wakeProject } from "./claude-routine.ts";
import type { RoutineService, Woken } from "./claude-routine.ts";

export type Sent = Effect.Effect<
  Readonly<{ id: number; woke: Woken }>,
  UpstreamFailed,
  RequestsDb | RoutineService
>;

export const sendRequest = (request: NewRequest): Sent =>
  Effect.zipWith(enqueue(request), wakeProject(request.project), ({ id }, woke) => ({ id, woke }));

export type SendArgs = Readonly<{ text: string; project?: string }>;

export const sendText = ({ input, sender }: Readonly<{ input: SendArgs; sender: string }>): Sent =>
  sendRequest({
    text: input.text,
    sender,
    project: Option.fromNullishOr(input.project),
    scheduleId: Option.none(),
    slot: Option.none(),
  });
