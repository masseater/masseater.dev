import {
  alchemyTasks,
  d1Tasks,
  deployCheckedBy,
  rejectsUnauthenticated,
  servesPage,
} from "@masseater.dev/cloudflare-account/run-tasks";
import { plover } from "@masseater.dev/plover/vite";
import { lapse } from "@r_masseater/masseater-utils/lapse";
import { defineConfig } from "vite-plus";
import type { UserConfig } from "vite-plus";

import { MCP_URL, SITE_ORIGIN } from "./src/shared/config/index.ts";

const appConfig: UserConfig = {
  run: {
    tasks: {
      ...alchemyTasks,
      "deploy:production": deployCheckedBy({
        stage: "production",
        checks: [
          servesPage({ url: `${SITE_ORIGIN}/`, marker: 'property="og:title"' }),
          servesPage({ url: `${SITE_ORIGIN}/videos`, marker: 'property="og:title"' }),
          servesPage({ url: `${SITE_ORIGIN}/search?keyword=a`, marker: 'property="og:title"' }),
          rejectsUnauthenticated(MCP_URL),
        ],
      }),
      verify: { command: [], dependsOn: ["auth:check"] },
      ...d1Tasks,
      "auth:generate":
        "auth generate --config auth.config.ts --output src/shared/auth/generated/auth.table.ts --yes",
      "auth:check":
        "auth generate --config auth.config.ts --output node_modules/.cache/auth.table.ts --yes && diff -u src/shared/auth/generated/auth.table.ts node_modules/.cache/auth.table.ts",
    },
  },
  test: { isolate: true, include: ["src/**/*.test.{ts,tsx}"] },
  plugins: [lapse(), plover()],
};

export default defineConfig(appConfig);
