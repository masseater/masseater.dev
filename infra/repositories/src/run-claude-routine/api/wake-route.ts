import { Effect } from "effect";
import type { Option } from "effect";

import type { AppStoreEnv } from "#/api/index.ts";
import { postRoute } from "#/credential/index.ts";
import { fireRoutine, receiveWake } from "#/run-claude-routine/model/index.ts";
import type { Desk } from "#/run-claude-routine/model/index.ts";

import { runSending } from "./run-sending.ts";

/** @hime5 repositories.wake-route.path */
const WAKE_PATH = "/holon/wake";

/** @hime5 repositories.wake-route.wake-env */
export type WakeEnv = AppStoreEnv & Readonly<{ HOLON_WAKE_SECRET: string }>;

export const wakeRoute = ({
  request,
  env,
  desk,
}: Readonly<{ request: Request; env: WakeEnv; desk: Desk }>): Option.Option<
  Effect.Effect<Response>
> =>
  postRoute({
    request,
    path: WAKE_PATH,
    name: "holon_wake",
    handle: () =>
      receiveWake({
        request,
        secret: env.HOLON_WAKE_SECRET,
        fire: Effect.promise(() => runSending(fireRoutine(desk))),
      }),
  });
