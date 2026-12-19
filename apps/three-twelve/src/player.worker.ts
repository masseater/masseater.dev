import { DurableObject, DurableObjectState, R2 } from "@alchemy.run/cloudflare";
import type { RuntimeContext } from "alchemy/RuntimeContext";
import { Effect, Option } from "effect";

import { alarmed, arm, isStoredToken, lastRun, storeToken } from "#/perform-alarm/index.ts";
import { Audio, PlayerImage } from "#/resources.ts";

export class Player extends DurableObject<Player>()(
  "Player",
  Effect.all([PlayerImage, R2.ReadWriteBucket(Audio)], { concurrency: 1 }).pipe(
    Effect.map(([, audio]) =>
      Effect.gen(function* playerInstance() {
        const { raw } = yield* DurableObjectState;
        return {
          setToken: (token: string): Effect.Effect<void> =>
            storeToken(raw.storage, token).pipe(Effect.orDie),
          isToken: (token: string): Effect.Effect<boolean> =>
            isStoredToken(raw.storage, token).pipe(Effect.orDie),
          arm: (startAt: number): Effect.Effect<void> =>
            arm(raw.storage, startAt).pipe(Effect.orDie),
          lastRun: (): Effect.Effect<unknown> =>
            lastRun(raw.storage).pipe(Effect.map(Option.getOrNull), Effect.orDie),
          alarm: (): Effect.Effect<void, never, RuntimeContext> =>
            audio.raw.pipe(
              Effect.flatMap((bucket) => alarmed(raw, bucket)),
              Effect.orDie,
            ),
        };
      }),
    ),
    Effect.provide(R2.ReadWriteBucketBinding),
  ),
) {}
