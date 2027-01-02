import { defineConfig, definePreset } from "@r_masseater/msch";
import { lapse, withOtelEnv } from "@r_masseater/workers-otel/lapse";

export default defineConfig(
  withOtelEnv({
    presets: {
      "usage-report": { endpoint: "https://telemetry.masseater.dev" },
      "local/memory-and-terms": definePreset({
        reason:
          "D1 へ書く Effect を watashi-mcp の writer に集め、日本語の正式名称を文章の検査から外す",
        parts: {
          textlint: {
            filters: {
              allowlist: {
                allow: [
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
                ],
              },
            },
          },
          lint: {
            overrides: [
              {
                files: ["apps/watashi-mcp/src/**/*.{ts,tsx}"],
                excludeFiles: [
                  "apps/watashi-mcp/src/**/*-writer.server.ts",
                  "apps/watashi-mcp/src/ledger/**",
                  "apps/watashi-mcp/src/mcp/import-statements/**",
                ],
                rules: { "msch-lint/db-writes-in-writers": "error" },
              },
            ],
          },
        },
      }),
    },
    run: { cache: { remote: { url: "https://task-cache.masseater.dev/projects" } } },
    gitHooks: {
      "pre-commit": [
        "vp exec lap staged -- env GOMEMLIMIT=4GiB vp staged",
        "vp exec lap msch-staged -- vp exec msch --staged",
      ],
      "pre-push": ["vp exec msch --pre-push", "vp exec lap pre-push -- vp exec msch verify verify"],
    },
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
      "mkosir/typescript-style-guide": {
        commit: "170074a0df9b07f4a4a78e3596ec1edf06a14da7",
        root: "skills",
        skills: ["typescript-discriminated-unions", "typescript-variables"],
      },
      "obra/superpowers": {
        commit: "522986dabe61efd8bee711a6ffe30df679cf6195",
        root: "skills",
        skills: ["systematic-debugging", "verification-before-completion"],
      },
    },
  }),
);
