import { runMainWith } from "@r_masseater/masseater-utils/node-main";
import { Command } from "effect/cli";

import { githubCredentials } from "#/api/index.ts";
import { cli } from "#/cli.ts";
import pkg from "#package.json" with { type: "json" };

cli.pipe(
  Command.run({ version: pkg.version }),
  runMainWith({ serviceName: pkg.name, services: githubCredentials }),
);
