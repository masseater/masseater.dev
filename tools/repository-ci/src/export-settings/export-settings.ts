import { setEnv } from "@r_masseater/node-repo/actions";
import { Config, Effect } from "effect";
import { Command } from "effect/cli";

import { parseSettings } from "./parse-settings.ts";

/** @hime5 repository-ci.export-settings.no-settings */
const NO_SETTINGS = "";

/**
 * @hime5 repository-ci.export-settings.export-settings
 * @internal
 */
export const exportSettings = Command.make("export-settings", {}, () =>
  Config.String("SETTINGS").pipe(
    Config.withDefault(NO_SETTINGS),
    Effect.flatMap(parseSettings),
    Effect.flatMap(setEnv),
  ),
);
