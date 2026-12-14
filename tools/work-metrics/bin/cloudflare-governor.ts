import { runMainWith } from "@r_masseater/node-repo/node-main";
import { Command } from "effect/cli";

import { cloudflare, cloudflareGovernorCommand } from "#/cloudflare-governor-command.ts";
import pkg from "#package.json" with { type: "json" };

cloudflareGovernorCommand.pipe(
  Command.run({ version: pkg.version }),
  runMainWith({ serviceName: pkg.name, services: cloudflare }),
);
