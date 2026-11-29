import {
  alchemyTasks,
  d1Tasks,
  deployCheckedBy,
  rejectsUnauthenticated,
  servesPage,
} from "@masseater.dev/cloudflare-account/run-tasks";
import tailwindcss from "@tailwindcss/vite";
import { devtools } from "@tanstack/devtools-vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import rsc from "@vitejs/plugin-rsc";
import { Array as Arr, Boolean as Bool, String as Str, pipe } from "effect";
import { lapse } from "lapse";
import { defineConfig } from "vite-plus";
import type { PluginOption, UserConfig } from "vite-plus";

import { MCP_URL, PUBLIC_APP, SITE_ORIGIN } from "./src/shared/config/index.ts";

const PUBLIC_MODE = "public";

const isStyle = (names: readonly string[]): boolean => pipe(names, Arr.some(Str.endsWith(".css")));

const publicBuild: UserConfig = {
  base: `${PUBLIC_APP.base}/`,
  plugins: [tailwindcss(), viteReact()],
  build: {
    outDir: `dist/public${PUBLIC_APP.base}`,
    emptyOutDir: true,
    cssCodeSplit: false,
    rolldownOptions: {
      input: { [PUBLIC_APP.entry]: "src/app/public/main.tsx" },
      output: {
        entryFileNames: PUBLIC_APP.scriptFile,
        assetFileNames: ({ names }: Readonly<{ names: readonly string[] }>): string =>
          Bool.match(isStyle(names), {
            onTrue: () => PUBLIC_APP.styleFile,
            onFalse: () => "assets/[name]-[hash][extname]",
          }),
      },
    },
  },
};

const appPlugins = (mode: string): PluginOption[] => {
  if (mode === "test") {
    return [];
  }
  return [
    devtools(),
    tailwindcss(),
    tanstackStart({
      srcDirectory: "src/app/start",
      rsc: { enabled: true },
    }),
    rsc(),
    viteReact(),
  ];
};

const appConfig = (mode: string): UserConfig => ({
  msch: {
    lint: {
      overrides: [
        {
          files: ["src/app/public/main.tsx"],
          rules: { "import/no-unassigned-import": ["error", { allow: ["**/*.css"] }] },
        },
      ],
    },
  },
  run: {
    tasks: {
      ...alchemyTasks,
      "deploy:production": deployCheckedBy({
        stage: "production",
        checks: [
          servesPage({ url: `${SITE_ORIGIN}/`, marker: 'property="og:title"' }),
          servesPage({ url: `${SITE_ORIGIN}/data/home.json`, marker: '"stats"' }),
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
  plugins: [lapse(), ...appPlugins(mode)],
});

export default defineConfig(({ mode }) =>
  Bool.match(mode === PUBLIC_MODE, { onTrue: () => publicBuild, onFalse: () => appConfig(mode) }),
);
