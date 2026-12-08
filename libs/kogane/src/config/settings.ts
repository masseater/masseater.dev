import { cacheRootEffect } from "@r_masseater/node-repo/cache";
import type { CacheRootError } from "@r_masseater/node-repo/cache";
import { Config, Duration, Effect, Option } from "effect";

/** @hime5 kogane.settings.idle-minutes */
const IDLE_MINUTES = 30;

/** @hime5 kogane.settings.idle-limit */
export const IDLE_LIMIT: Duration.Duration = Duration.minutes(IDLE_MINUTES);

/** @hime5 kogane.settings.server-flag */
export const SERVER_FLAG = "data";

/** @hime5 kogane.settings.data-directory */
export const dataDirectory: Effect.Effect<string, Config.ConfigError | CacheRootError> =
  Config.option(Config.String("CLAUDE_PLUGIN_DATA")).pipe(
    Effect.flatMap(
      Option.match({
        onSome: Effect.succeed,
        onNone: () => cacheRootEffect(["kogane"]),
      }),
    ),
  );
