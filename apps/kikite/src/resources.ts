import { Containers, SecretsStore } from "@alchemy.run/cloudflare";
import { japanDatabase } from "@masseater.dev/cloudflare-account/japan-database";
import { Build } from "alchemy/Command";
import { Effect, FileSystem, Option, Schema } from "effect";

import { INTERVIEWER_IMAGE } from "#/config/index.ts";

/** @hime5 kikite.resources.broker */
const broker = { stack: "masseater-dev-credential-broker", stage: "prod" };

/** @hime5 kikite.resources.sdk-package */
const SdkPackage = Schema.fromJsonString(Schema.Struct({ version: Schema.String }));

/** @hime5 kikite.resources.agent-sdk-version */
const agentSdkVersion = Effect.gen(function* agentSdkVersion() {
  const fs = yield* FileSystem.FileSystem;
  const manifest = yield* Effect.fromOption(
    Option.fromUndefinedOr(
      process
        .getBuiltinModule("node:module")
        .findPackageJSON("@anthropic-ai/claude-agent-sdk", import.meta.url),
    ),
  );
  const json = yield* fs.readFileString(manifest);
  const { version } = yield* Schema.decodeEffect(SdkPackage)(json);
  return version;
}).pipe(Effect.orDie);

/** @hime5 kikite.resources.bundle-dir */
const BUNDLE_DIR = "dist/server";

export const InterviewerImage = Containers.Container(
  INTERVIEWER_IMAGE,
  Effect.gen(function* interviewerImage() {
    const version = yield* agentSdkVersion;
    const { outdir } = yield* Build("InterviewerBundle", {
      command: "vp pack",
      outdir: BUNDLE_DIR,
      memo: {
        include: [
          "src/server/**",
          "src/generate-interview/**",
          "src/api/**",
          "src/config/**",
          "*.ts",
          "package.json",
        ],
        exclude: ["**/*.test.ts", "alchemy.run.ts", "src/server/dev.ts"],
      },
    });
    return {
      schedulingPolicy: "durable_object" as const,
      context: outdir,
      dockerfile: "Containerfile",
      build: { args: { AGENT_SDK_VERSION: version } },
    };
  }),
);

/** @hime5 kikite.resources.claude-token */
export const ClaudeToken = SecretsStore.Secret.ref("CiClaudeCodeOauthToken", broker);

/** @hime5 kikite.resources.sessions */
export const Sessions = japanDatabase("Sessions", {
  migrations: "./migrations",
  name: Option.none(),
});
