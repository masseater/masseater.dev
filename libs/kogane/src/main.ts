#!/usr/bin/env node
import { runMain } from "@r_masseater/node-repo/node-main";
import { Command } from "effect/cli";

import { kogane } from "./cli.ts";
import { VERSION } from "./version.ts";

kogane.pipe(Command.run({ version: VERSION }), runMain("kogane"));
