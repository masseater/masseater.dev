#!/usr/bin/env node
import { start } from "@r_masseater/node-repo/command";

import manifest from "#package.json" with { type: "json" };

const { watashi: command } = await import("./cli.ts");

start(manifest, { command });
