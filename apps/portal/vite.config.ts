import {
  alchemyTasks,
  deployCheckedBy,
  rejectsUnauthenticated,
} from "@masseater.dev/cloudflare-account/run-tasks";
import { plover } from "@masseater.dev/plover/vite";
import tailwindcss from "@tailwindcss/vite";
import { lapse } from "lapse";
import { defineConfig } from "vite-plus";
import type { PluginOption } from "vite-plus";

import { SITE_HOST } from "./src/shared/config/index.ts";

const appPlugins = (mode: string): PluginOption[] => {
  if (mode === "test") {
    return [];
  }
  return [tailwindcss(), plover()];
};

export default defineConfig(({ mode }) => ({
  run: {
    tasks: {
      ...alchemyTasks,
      "deploy:production": {
        ...deployCheckedBy({
          stage: "prod",
          checks: [rejectsUnauthenticated(`https://${SITE_HOST}/`)],
        }),
        dependsOn: [
          "watashi-mcp#deploy:production",
          "sundries#deploy:production",
          "holon-mcp#deploy:production",
        ],
      },
    },
  },
  test: { include: ["src/**/*.test.ts"] },
  plugins: [lapse(), ...appPlugins(mode)],
}));
