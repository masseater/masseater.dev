import { enableCompileCache } from "node:module";

enableCompileCache();

const { runCloudflareTokens } = await import("#/cloudflare-tokens-command.ts");

runCloudflareTokens();
