import type { RequestsRpc } from "@r_masseater/holon";
import { Effect, Schema } from "effect";

import type { AppStoreEnv } from "./app-store.ts";

type HolonRequest = Parameters<RequestsRpc["send"]>[0];

/** @hime5 repositories.claude-requests.queued-env */
export type QueuedEnv = AppStoreEnv &
  Readonly<{
    HOLON_REQUESTS: Readonly<{
      send: (request: HolonRequest) => Promise<unknown>;
      hasUnread: (member: string) => Promise<boolean>;
    }>;
  }>;

const taggedError = Schema.TaggedError;

class QueueRefused extends taggedError<QueueRefused, { readonly brand: unique symbol }>()(
  "QueueRefused",
  { reason: Schema.String },
) {}

export const queueRequest = ({
  env,
  request,
}: Readonly<{ env: QueuedEnv; request: HolonRequest }>): Effect.Effect<void> =>
  Effect.tryPromise({
    try: () => env.HOLON_REQUESTS.send(request),
    catch: (cause) => QueueRefused.make({ reason: String(cause) }),
  }).pipe(Effect.orDie, Effect.asVoid);
