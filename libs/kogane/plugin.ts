import { definePlugin } from "@r_masseater/agent-effect-plugins";

import { promptHook } from "./src/prompt-hook.ts";

/** @hime5 kogane.plugin.plugin */
export const plugin = definePlugin({
  entry: import.meta.url,
  hooks: [promptHook],
  manifest: {
    author: { name: "masseater", url: "https://github.com/masseater" },
    homepage: "https://github.com/masseater/masseater.dev/tree/main/libs/kogane#readme",
    repository: "https://github.com/masseater/masseater.dev",
    license: "MIT",
  },
});
