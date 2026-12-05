#!/usr/bin/env node
import { runMain } from "@r_masseater/masseater-utils/node-main";
import { Command } from "effect/cli";

import { watashi } from "./cli.ts";
import { VERSION } from "./version.ts";

watashi.pipe(Command.run({ version: VERSION }), runMain("watashi"));
