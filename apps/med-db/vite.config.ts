import {
  alchemyTasks,
  d1Tasks,
  deployCheckedBy,
  rejectsUnauthenticated,
  servesPage,
} from "@masseater.dev/cloudflare-account/run-tasks";
import { plover } from "@masseater.dev/plover/vite";
import tailwindcss from "@tailwindcss/vite";
import viteReact from "@vitejs/plugin-react";
import { Array as Arr, Boolean as Bool, Effect, Path, String as Str, pipe } from "effect";
import type { NoSuchElementError } from "effect/Cause";
import { lapse } from "lapse";
import { build, defineConfig } from "vite-plus";
import type { InlineConfig, Plugin, UserConfig, ViteBuilder } from "vite-plus";

import { MCP_URL, PUBLIC_APP, SITE_ORIGIN } from "./src/shared/config/index.ts";

const isStyle = (names: readonly string[]): boolean => pipe(names, Arr.some(Str.endsWith(".css")));

const publicBuild = (outDir: string): InlineConfig => ({
  configFile: false,
  base: `${PUBLIC_APP.base}/`,
  plugins: [tailwindcss(), viteReact()],
  build: {
    outDir,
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
});

const publicOutDir = (builder: ViteBuilder): Effect.Effect<string, NoSuchElementError, Path.Path> =>
  Effect.gen(function* outDirOf() {
    const path = yield* Path.Path;
    const { config } = yield* Effect.fromNullishOr(builder.environments["client"]);
    return path.resolve(config.root, config.build.outDir, PUBLIC_APP.dir);
  });

const publicApp = (): Plugin => ({
  name: "med-db:public-app",
  buildApp: {
    order: "post",
    handler: (builder): Promise<void> =>
      pipe(
        publicOutDir(builder),
        Effect.flatMap((outDir) => Effect.promise(() => build(publicBuild(outDir)))),
        Effect.asVoid,
        Effect.provide(Path.layer),
        Effect.runPromise,
      ),
  },
});

const appConfig: UserConfig = {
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
  plugins: [lapse(), plover(), publicApp()],
};

export default defineConfig(appConfig);
