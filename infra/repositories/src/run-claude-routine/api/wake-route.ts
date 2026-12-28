import { runner } from "@r_masseater/workers-otel/workers-tracing/effect";
import { Effect, Layer, Logger } from "effect";
import type { Option } from "effect";
import { layer as fetchHttpClient } from "effect/http/FetchHttpClient";

import type { AppStoreEnv } from "#/api/index.ts";
import { postRoute } from "#/credential/index.ts";
import { fireRoutine, receiveWake } from "#/run-claude-routine/model/index.ts";

/** @hime5 repositories.wake-route.path */
const WAKE_PATH = "/holon/wake";

/** @hime5 repositories.wake-route.wake-env */
export type WakeEnv = AppStoreEnv & Readonly<{ HOLON_WAKE_SECRET: string }>;

/** @hime5 repositories.wake-route.logger */
const logger = Logger.layer([Logger.withLeveledConsole(Logger.formatStructured)]);

const firing = runner(Layer.mergeAll(logger, fetchHttpClient));

export const wakeRoute = ({
  request,
  env,
}: Readonly<{ request: Request; env: WakeEnv }>): Option.Option<Effect.Effect<Response>> =>
  postRoute({
    request,
    path: WAKE_PATH,
    name: "holon_wake",
    handle: () =>
      receiveWake({
        request,
        secret: env.HOLON_WAKE_SECRET,
        fire: Effect.promise(() => firing(fireRoutine(env))),
      }),
  });
