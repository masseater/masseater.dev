import { enableCompileCache } from "node:module";

enableCompileCache();

const { CredentialsFromEnv } = await import("@distilled.cloud/github/Credentials");
const { runMainWith } = await import("@r_masseater/node-repo/node-main");
const { monkeyTest } = await import("#/monkey-test.ts");

runMainWith({ serviceName: "monkey-test", services: CredentialsFromEnv })(monkeyTest);
