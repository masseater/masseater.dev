import { CredentialsFromEnv } from "@distilled.cloud/cloudflare/Credentials";
import { runMainWith } from "@r_masseater/masseater-utils/node-main";
import { Command } from "effect/cli";

import { dailyCommand, saveCommand } from "#/app/daily-command.ts";
import { pruneCommand } from "#/features/prune-versions/index.ts";
import pkg from "#package.json" with { type: "json" };

const command = Command.make("nimado-collect").pipe(
  Command.withSubcommands([dailyCommand, pruneCommand, saveCommand]),
);

command.pipe(
  Command.run({ version: pkg.version }),
  runMainWith({ serviceName: pkg.name, services: CredentialsFromEnv }),
);
