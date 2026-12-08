import { ownerSiteRun, rejectsUnauthenticated } from "@masseater.dev/cloudflare-account/run-tasks";
import { lapse } from "@r_masseater/workers-otel/lapse";
import tailwindcss from "@tailwindcss/vite";
import viteReact from "@vitejs/plugin-react";
import { String as Str } from "effect";
import { defineConfig } from "vite-plus";

import { DEV_PROXY, interviewerDev } from "./src/app/server/dev.ts";
import { HOST } from "./src/shared/config/index.ts";

/** @hime5 kikite.vite.config.agent-sdk */
const AGENT_SDK = "@anthropic-ai/claude-agent-sdk";

export default defineConfig({
  run: ownerSiteRun([rejectsUnauthenticated(`https://${HOST}/`)]),
  plugins: [lapse(), tailwindcss(), viteReact(), interviewerDev()],
  server: { proxy: DEV_PROXY },
  build: { outDir: "dist/client" },
  pack: {
    entry: { server: "src/app/server/main.ts" },
    outDir: "dist/server",
    platform: "node",
    format: "esm",
    fixedExtension: true,
    dts: false,
    deps: {
      neverBundle: [AGENT_SDK],
      alwaysBundle: (id) => !Str.startsWith(AGENT_SDK)(id),
    },
    copy: [{ from: "src/app/server/Containerfile", to: "dist/server" }],
  },
  test: {
    isolate: false,
    include: ["**/*.test.ts"],
    server: { deps: { inline: ["@effect/vitest"] } },
  },
});
