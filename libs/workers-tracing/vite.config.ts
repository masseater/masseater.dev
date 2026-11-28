import { LOCKED } from "@r_masseater/msch/locked-inputs";
import { checkPackage, createPackageFromTarballData } from "@r_masseater/vite-plus-adopt/attw";
import { otlp } from "@r_masseater/vitest-otlp";
import { OTEL_ENV, lapse } from "lapse";
import { defineConfig } from "vite-plus";

export default defineConfig({
  msch: {
    publish: { installSize: "0 B" },
    devDependencies: {
      "Workers のスパンは Miniflare で Worker を動かしてテストする": {
        dependencies: ["miniflare"],
      },
    },
  },
  run: {
    tasks: {
      test: { command: "vp test run", cache: { ...LOCKED, untrackedEnv: OTEL_ENV } },
      build: { command: "vp pack", cache: LOCKED },
    },
  },
  plugins: [lapse(), otlp()],
  pack: {
    entry: {
      alchemy: "src/app/alchemy.ts",
      "browser-logs": "src/app/browser-logs.ts",
      "browser-spans": "src/app/browser-spans.ts",
      effect: "src/app/effect-tracing.ts",
      "effect.plain": "src/app/effect-tracing.plain.ts",
      elysia: "src/app/elysia.ts",
      "elysia.plain": "src/app/elysia.plain.ts",
      oxlint: "src/app/oxlint.ts",
      "tanstack-start": "src/app/tanstack-start.ts",
      "tanstack-start.plain": "src/app/tanstack-start.plain.ts",
      traces: "bin/workers-traces.ts",
      "trace-sink": "src/app/trace-sink.ts",
      "workers-ai": "src/app/workers-ai.ts",
    },
    platform: "neutral",
    sourcemap: true,
    publint: { strict: true },
    attw: {
      module: { checkPackage, createPackageFromTarballData },
      profile: "esm-only",
      level: "error",
    },
    dts: true,
    external: [
      /^cloudflare:/u,
      /^node:/u,
      /^alchemy/u,
      /^@alchemy\.run\//u,
      /^@distilled\.cloud\//u,
      /^@effect\/platform-node/u,
    ],
  },
  test: {
    include: ["src/**/*.test.ts"],
    testTimeout: 60_000,
  },
});
