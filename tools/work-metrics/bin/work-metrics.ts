import { enableCompileCache } from "node:module";

enableCompileCache();

const { runMainWith } = await import("@r_masseater/node-repo/node-main");
const { Layer } = await import("effect");
const { Command } = await import("effect/cli");
const { githubCredentials } = await import("#/api/index.ts");
const { cli } = await import("#/cli.ts");
const { cloudflare } = await import("#/cloudflare-governor-command.ts");
const { default: pkg } = await import("#package.json", { with: { type: "json" } });

cli.pipe(
  Command.run({ version: pkg.version }),
  runMainWith({ serviceName: pkg.name, services: Layer.mergeAll(githubCredentials, cloudflare) }),
);
