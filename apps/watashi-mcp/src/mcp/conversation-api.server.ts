import { Effect, Match } from "effect";

import { methodNotAllowed } from "#/api/index.ts";
import { guarded } from "#/auth/index.server.ts";
import type { Gate, Principal, Serve } from "#/auth/index.server.ts";
import { importMemos } from "#/manage-memory/index.server.ts";
import { offset, upload } from "#/store-conversations/index.server.ts";

import type { WatashiServices } from "./layer.server.ts";

const conversations = (
  request: Request,
  principal: Principal,
): Effect.Effect<Response, never, WatashiServices> =>
  Match.value(request.method).pipe(
    Match.when("GET", () => offset(request)),
    Match.when("PUT", () => upload(request, principal)),
    Match.orElse(() => Effect.succeed(methodNotAllowed())),
  );

const memories = (
  request: Request,
  principal: Principal,
): Effect.Effect<Response, never, WatashiServices> =>
  Match.value(request.method).pipe(
    Match.when("PUT", () => importMemos(request, principal)),
    Match.orElse(() => Effect.succeed(methodNotAllowed())),
  );

/** @internal */
export const serveConversations = (gate: Gate<WatashiServices>): Serve =>
  guarded(gate)(conversations);

/** @internal */
export const serveMemories = (gate: Gate<WatashiServices>): Serve => guarded(gate)(memories);
