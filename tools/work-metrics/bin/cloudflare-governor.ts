import { enableCompileCache } from "node:module";

enableCompileCache();

const { runMainWith } = await import("@r_masseater/node-repo/node-main");
const { Command } = await import("effect/cli");
const { cloudflare, cloudflareGovernorCommand } = await import("#/cloudflare-governor-command.ts");
const { default: pkg } = await import("#package.json", { with: { type: "json" } });

cloudflareGovernorCommand.pipe(
  Command.run({ version: pkg.version }),
  runMainWith({ serviceName: pkg.name, services: cloudflare }),
);
