import { enableCompileCache } from "node:module";

enableCompileCache();

const { CredentialsFromEnv } = await import("@distilled.cloud/github/Credentials");
const { runMainWith } = await import("@r_masseater/node-repo/node-main");
const { check } = await import("#/check.ts");

runMainWith({ serviceName: "workers-ai-check", services: CredentialsFromEnv })(check());
