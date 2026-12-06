import { lapse, withOtelEnv } from "@r_masseater/masseater-utils/lapse";
import { cargoInputs } from "@r_masseater/msch/cargo-inputs";
import { repositoryConfig } from "@r_masseater/msch/config";
import { workspaceSettings } from "@r_masseater/msch/workspace-settings";
import { defineConfig } from "vite-plus";

const workspace = await workspaceSettings({ root: import.meta.dirname });

const repository = repositoryConfig({
  workspace,
  commit: { subjectScripts: ["Hiragana", "Katakana", "Han"] },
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
    ignoreDependencies: ["@effect/language-service", "oxlint-tsgolint"],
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
      ignore: ["**/generated/**", "**/routeTree.gen.ts"],
    },
    framework: [
      {
        name: "buf",
        enablers: ["@bufbuild/buf"],
        configPatterns: ["**/buf.gen.yaml"],
        toolingDependencies: ["@bufbuild/buf"],
      },
      {
        name: "tanstack-start-fsd",
        enablers: ["@tanstack/react-start"],
        entryPointRole: "runtime",
        entryPoints: [
          "src/app/{,start/}{router,start,client,server}.{ts,tsx}",
          "src/app/server/index.{ts,tsx}",
          "src/app/{,start/}routes/**/*.{ts,tsx}",
        ],
        alwaysUsed: ["src/app/{,start/}routeTree.gen.ts"],
      },
      {
        name: "vite-spa-fsd",
        enablers: ["vite-plus"],
        entryPointRole: "runtime",
        entryPoints: ["src/app/*/main.{ts,tsx}"],
      },
      {
        name: "remotion-fsd",
        enablers: ["@remotion/cli"],
        entryPointRole: "runtime",
        entryPoints: ["src/app/index.{ts,tsx}", "src/pages/*/*.{ts,tsx}"],
      },
      {
        name: "effect-ui-site",
        enablers: ["@effect/ui"],
        entryPointRole: "runtime",
        entryPoints: ["src/app/entry.{server,client}.ts"],
      },
      {
        name: "plover",
        enablers: ["@masseater.dev/plover"],
        entryPointRole: "runtime",
        entryPoints: ["src/**/*.server.ts"],
        alwaysUsed: ["src/app/generated/plover.ts", "src/app/styles.css"],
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
        toolingDependencies: ["@ast-grep/cli", "eslint-plugin-no-comments", "publint"],
      },
      {
        name: "better-auth-cli",
        enablers: ["auth"],
        entryPoints: ["auth.config.ts"],
      },
    ],
    rules: {
      "coverage-gaps": "off",
    },
  },
  cargo: { inputs: await cargoInputs({ directory: import.meta.dirname }) },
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
    remoteCache: "https://task-cache.masseater.dev/projects/masseater.dev",
    tasks: { "db-check-all": "vp run -r db:check" },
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
    "elysiajs/skills": {
      commit: "1466d85aa4f2a0fec91f71311e65bbfa91aa7dc5",
      skills: ["elysiajs"],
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
    "nanaism/yomiyasu": {
      commit: "3979c750b5e1fe9892bd47bb354f0fb51d534ff2",
      root: "skills",
      skills: ["yomiyasu"],
    },
    "obra/superpowers": {
      commit: "22f0b463e7a5e579904dd6211a520321035526f7",
      root: "skills",
      skills: ["systematic-debugging", "verification-before-completion"],
    },
    "philtzjp/skills": {
      commit: "996c255918e69d657641e17bfc08a1262e66ba88",
      root: ".agents/skills",
      skills: [
        "analytics",
        "api-design",
        "commit-and-git",
        "conventions",
        "cursor-hook-authoring",
        "data-migration",
        "db",
        "e2e-testing",
        "e2etest",
        "errorpage",
        "github",
        "google-analytics",
        "hono",
        "issue-branch-pr-flow",
        "japanese",
        "japanese-writing",
        "knowledge-elicitation",
        "m4l-project",
        "refresh-skills",
        "skill-escalation",
        "skill-selection",
        "turborepo",
        "typescript-monorepo",
      ],
    },
    "remotion-dev/skills": {
      commit: "10b5cd071dbddba63e0cf14f651a0dea529eae53",
      root: "skills",
      skills: [
        "remotion-best-practices",
        "remotion-captions",
        "remotion-markup",
        "remotion-multimedia",
        "remotion-render",
        "remotion-studio",
      ],
    },
    "shadcn-ui/ui": {
      commit: "28ec0d7ad085fac9a03605318684cc8faa29917b",
      root: "skills",
      skills: ["shadcn"],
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
    "open-telemetry/opentelemetry-collector-releases": { version: "0.166.0", bin: ["otelcol"] },
    "open-telemetry/weaver": { version: "0.28.0" },
  },
  msch: {
    workspaceAgentsMd: true,
    comments: { allow: ["(?:note|pass|text|glyphs|dispatch):", "^app-html$"] },
  },
});
