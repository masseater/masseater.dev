import { enableCompileCache } from "node:module";

enableCompileCache();

const { CredentialsFromEnv } = await import("@distilled.cloud/cloudflare/Credentials");
const { runMainWith } = await import("@r_masseater/node-repo/node-main");
const { Command } = await import("effect/cli");
const { dailyCommand, saveCommand } = await import("#/daily-command.ts");
const { pruneCommand } = await import("#/prune-versions/index.ts");
const { default: pkg } = await import("#package.json", { with: { type: "json" } });

/** @hime5 nimado-collect.nimado-collect.command */
const command = Command.make("nimado-collect").pipe(
  Command.withSubcommands([dailyCommand, pruneCommand, saveCommand]),
);

command.pipe(
  Command.run({ version: pkg.version }),
  runMainWith({ serviceName: pkg.name, services: CredentialsFromEnv }),
);
