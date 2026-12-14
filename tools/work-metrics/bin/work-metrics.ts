import { runMainWith } from "@r_masseater/node-repo/node-main";
import { Layer } from "effect";
import { Command } from "effect/cli";

import { githubCredentials } from "#/api/index.ts";
import { cli } from "#/cli.ts";
import { cloudflare } from "#/cloudflare-governor-command.ts";
import pkg from "#package.json" with { type: "json" };

cli.pipe(
  Command.run({ version: pkg.version }),
  runMainWith({ serviceName: pkg.name, services: Layer.mergeAll(githubCredentials, cloudflare) }),
);
