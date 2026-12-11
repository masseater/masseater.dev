import { repositoryConfig } from "@r_masseater/msch/config";
import { lapse, withOtelEnv } from "@r_masseater/workers-otel/lapse";
import { defineConfig } from "vite-plus";

/** @hime5 root.config.repository */
const repository = await repositoryConfig({
  root: import.meta.dirname,
  usage: { endpoint: "https://telemetry.masseater.dev" },
  fallow: {
    production: true,
    entry: ["*/*/bin/*.ts", "**/*.test.html", "apps/*/*/index.html"],
    ignoreUnresolvedImports: ["/vision/**"],
    dynamicallyLoaded: ["**/*.d.*.ts"],
    ignoreExports: [
      {
        file: "**/generated/**",
        exports: ["*"],
      },
    ],
    overrides: [
      {
        files: ["**/generated/**"],
        rules: {
          "unused-enum-members": "off",
        },
      },
    ],
    ignoreDependencies: ["oxlint-tsgolint"],
    boundaries: {
      zones: [
        {
          name: "tests",
          patterns: ["**/*.test.*", "**/*.test.*.*"],
        },
        {
          name: "apps",
          autoDiscover: ["apps"],
        },
        {
          name: "libs",
          patterns: ["libs/**"],
        },
        {
          name: "tools",
          patterns: ["tools/**"],
          autoDiscover: ["tools"],
        },
        {
          name: "infra",
          patterns: ["infra/**"],
          autoDiscover: ["infra"],
        },
      ],
      rules: [
        {
          from: "apps",
          allow: ["libs", "infra"],
        },
        {
          from: "libs",
          allow: [],
        },
        {
          from: "tools",
          allow: ["libs"],
        },
        {
          from: "infra",
          allow: ["libs"],
        },
      ],
    },
    health: {
      ignore: ["**/generated/**"],
    },
    duplicates: {
      ignore: ["**/generated/**"],
    },
    framework: [
      {
        name: "vite-spa",
        enablers: ["vite-plus"],
        entryPointRole: "runtime",
        entryPoints: ["src/*/main.{ts,tsx}", "src/main.{ts,tsx}"],
      },
      {
        name: "effect-ui-site",
        enablers: ["effect"],
        entryPointRole: "runtime",
        entryPoints: ["src/entry.{server,client}.ts"],
      },
      {
        name: "plover",
        enablers: ["@masseater.dev/plover"],
        entryPointRole: "runtime",
        entryPoints: ["src/**/*.server.ts"],
        alwaysUsed: ["src/generated/plover.ts", "src/styles.css"],
      },
      {
        name: "alchemy-stacks",
        enablers: ["alchemy"],
        entryPoints: ["alchemy.*.ts"],
      },
      {
        name: "vite-plus",
        enablers: ["vite-plus"],
        entryPoints: ["vite.config.ts"],
        toolingDependencies: ["publint"],
      },
    ],
    rules: {
      "coverage-gaps": "off",
    },
  },
  comments: {
    allow: [
      { files: ["**/*.{frag,glsl,wgsl}"], field: "note" },
      { files: ["**/*.{frag,glsl,wgsl}"], field: "pass" },
      { files: ["**/*.{frag,glsl,wgsl}"], text: "pass:" },
      { files: ["**/*.{frag,glsl,wgsl}"], field: "text" },
      { files: ["**/*.{frag,glsl,wgsl}"], text: "text: 888888" },
      { files: ["**/*.{frag,glsl,wgsl}"], field: "glyphs" },
      { files: ["**/*.wgsl"], text: "dispatch: 24" },
      { files: ["**/*.wgsl"], text: "dispatch: 60" },
      { files: ["**/*.wgsl"], text: "dispatch: 512" },
      { files: ["**/*.wgsl"], text: "dispatch: 2048" },
      {
        files: ["apps/*/drizzle/**/*.sql", "apps/*/migrations/**/*.sql"],
        text: "> statement-breakpoint",
      },
    ],
  },
  textlint: {
    properNouns: [
      "個人情報保護法",
      "中小企業基盤整備機構",
      "小規模企業共済",
      "中小企業倒産防止共済",
      "情報処理推進機構",
      "情報通信研究機構",
      "国立情報学研究所",
      "日本情報経済社会推進協会",
      "国立研究開発法人",
      "大学共同利用機関",
      "ぶいあーる!",
      "超かぐや姫!",
      "超かぐや姫！",
      "Beat This!",
    ],
  },
  run: {
    remoteCache: "https://task-cache.masseater.dev/projects",
    tasks: {
      "db-check-all": "vp run -r db:check",
      "browser-imports": "node libs/plover/bin/check-browser-imports.ts",
    },
  },
  tools: {
    dotnet: {
      version: "11.0.100",
      base: "https://builds.dotnet.microsoft.com/dotnet/Sdk/{version}",
      bin: ["dotnet"],
      assets: {
        "darwin-arm64": "dotnet-sdk-{version}-osx-arm64.tar.gz",
        "darwin-x64": "dotnet-sdk-{version}-osx-x64.tar.gz",
        "linux-arm64": "dotnet-sdk-{version}-linux-arm64.tar.gz",
        "linux-x64": "dotnet-sdk-{version}-linux-x64.tar.gz",
        "win32-x64": "dotnet-sdk-{version}-win-x64.zip",
      },
    },
  },
  gitHooks: {
    "pre-commit": [
      "vp exec lap staged -- env GOMEMLIMIT=4GiB vp staged",
      "vp exec lap msch-staged -- vp exec msch --staged",
    ],
    "pre-push": ["vp exec msch --pre-push", "vp exec lap pre-push -- vp run verify"],
  },
});

export default defineConfig({
  ...withOtelEnv(repository),
  plugins: [lapse()],
  skills: {
    "artouc/stop-describe-ui": {
      commit: "251a859f6e40645030e1ae69fa4b501c851eac9c",
      root: "skills",
      skills: ["stop-describing-ui"],
    },
    "better-auth/skills": {
      commit: "20c9e88a5c007461a703f1c213572b073196113e",
      skills: [
        "better-auth-best-practices",
        "better-auth-security-best-practices",
        "email-and-password-best-practices",
      ],
    },
    "cloudflare/skills": {
      commit: "47dfc2ce969bf62acf8bc231198ade4bb02712e0",
      root: "skills",
      skills: ["cloudflare", "workers-best-practices"],
    },
    "Effect-TS/skills": {
      commit: "155c50c911f9c99c294ef8a4461981c5bbe6453e",
      root: "skills",
      skills: ["effect-ts"],
    },
    "feature-sliced/skills": {
      commit: "5e95aaebb84541742686e56352b7569acf4306f1",
      skills: ["feature-sliced-design"],
    },
    "mkosir/typescript-style-guide": {
      commit: "170074a0df9b07f4a4a78e3596ec1edf06a14da7",
      root: "skills",
      skills: ["typescript-discriminated-unions", "typescript-variables"],
    },
    "obra/superpowers": {
      commit: "22f0b463e7a5e579904dd6211a520321035526f7",
      root: "skills",
      skills: ["systematic-debugging", "verification-before-completion"],
    },
    "philtzjp/skills": {
      commit: "996c255918e69d657641e17bfc08a1262e66ba88",
      root: ".agents/skills",
      skills: ["analytics", "db", "errorpage", "japanese"],
    },
    "shadcn-ui/ui": {
      commit: "c666d3cf934de461faf5ebfb24717cf06ab3bbd5",
      root: "skills",
      skills: ["shadcn"],
    },
  },
  msch: {
    devDependencies: {
      "lapse() in every Vitest workspace exports spans through the OpenTelemetry Node SDK, an optional peer of workers-otel":
        { use: ["instrumentation"] },
    },
  },
});
