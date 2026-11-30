import type { UpstreamFailed } from "@masseater.dev/mcp-tool-call";
import { Effect, Option } from "effect";

import { enqueue, wakeIfDue } from "#/entities/claude-request/index.ts";
import type { NewRequest, Services, Woken } from "#/entities/claude-request/index.ts";

export type Sent = Effect.Effect<Readonly<{ id: number; woke: Woken }>, UpstreamFailed, Services>;

export const sendRequest = (request: NewRequest): Sent =>
  Effect.zipWith(enqueue(request), wakeIfDue(request.project), ({ id }, woke) => ({ id, woke }));

export type SendArgs = Readonly<{ text: string; project?: string }>;

export const sendText = ({ input, sender }: Readonly<{ input: SendArgs; sender: string }>): Sent =>
  sendRequest({
    text: input.text,
    sender,
    project: Option.fromNullishOr(input.project),
    scheduleId: Option.none(),
    slot: Option.none(),
  });
