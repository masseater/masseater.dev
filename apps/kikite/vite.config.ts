import { alchemyTasks } from "@masseater.dev/cloudflare-account/run-tasks";
import { lapse } from "@r_masseater/workers-otel/lapse";
import tailwindcss from "@tailwindcss/vite";
import viteReact from "@vitejs/plugin-react";
import { String as Str } from "effect";
import { defineConfig } from "vite-plus";

import { DEV_PROXY, interviewerDev } from "./src/server/index.ts";

/** @hime5 kikite.vite.config.agent-sdk */
const AGENT_SDK = "@anthropic-ai/claude-agent-sdk";

export default defineConfig({
  run: {
    tasks: {
      ...alchemyTasks,
      retire: {
        command:
          "alchemy state rm masseater-dev-kikite/prod/SessionsJapan && alchemy destroy --stage prod --yes",
        cache: false,
      },
    },
  },
  plugins: [lapse(), tailwindcss(), viteReact(), interviewerDev()],
  server: { proxy: DEV_PROXY },
  build: { outDir: "dist/client", rolldownOptions: { output: { keepNames: true } } },
  pack: {
    entry: { server: "src/server/main.ts" },
    outDir: "dist/server",
    platform: "node",
    format: "esm",
    fixedExtension: true,
    dts: false,
    deps: {
      neverBundle: [AGENT_SDK],
      alwaysBundle: (id) => !Str.startsWith(AGENT_SDK)(id),
    },
    copy: [{ from: "src/server/Containerfile", to: "dist/server" }],
  },
  test: {
    isolate: false,
    include: ["**/*.test.ts"],
    server: { deps: { inline: ["@effect/vitest"] } },
  },
});
