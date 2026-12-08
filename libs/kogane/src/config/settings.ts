import { cacheRootEffect } from "@r_masseater/masseater-utils/cache";
import type { CacheRootError } from "@r_masseater/masseater-utils/cache";
import { Config, Duration, Effect, Option } from "effect";

const IDLE_MINUTES = 30;

export const IDLE_LIMIT: Duration.Duration = Duration.minutes(IDLE_MINUTES);
export const SERVER_FLAG = "data";

export const dataDirectory: Effect.Effect<string, Config.ConfigError | CacheRootError> =
  Config.option(Config.String("CLAUDE_PLUGIN_DATA")).pipe(
    Effect.flatMap(
      Option.match({
        onSome: Effect.succeed,
        onNone: () => cacheRootEffect(["kogane"]),
      }),
    ),
  );
