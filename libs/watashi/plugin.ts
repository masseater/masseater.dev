import { definePlugin } from "@r_masseater/agent-effect-plugins";

import { stopHook } from "./src/commands/hook-command.ts";

/** @hime5 watashi.plugin.plugin */
export const plugin = definePlugin({
  entry: import.meta.url,
  hooks: [stopHook],
  manifest: {
    author: { name: "masseater", url: "https://github.com/masseater" },
    homepage: "https://github.com/masseater/masseater.dev/tree/main/libs/watashi#readme",
    repository: "https://github.com/masseater/masseater.dev",
    license: "AGPL-3.0-only",
  },
});
