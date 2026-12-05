import {
  alchemyTasks,
  deployCheckedBy,
  rejectsUnauthenticated,
} from "@masseater.dev/cloudflare-account/run-tasks";
import { lapse } from "@r_masseater/masseater-utils/lapse";
import { defineConfig } from "vite-plus";

import { MCP_URL } from "./src/shared/config/index.ts";

export default defineConfig({
  run: {
    tasks: {
      ...alchemyTasks,
      "deploy:production": {
        ...deployCheckedBy({ stage: "prod", checks: [rejectsUnauthenticated(MCP_URL)] }),
        dependsOn: ["holon-mcp#deploy:production"],
      },
    },
  },
  plugins: [lapse()],
  test: { isolate: true, include: ["src/**/*.test.ts"] },
});
