#!/usr/bin/env node
import { start } from "@r_masseater/node-repo/command";

import manifest from "#package.json" with { type: "json" };

const { deployProduction: command } = await import("#/deploy-production/index.ts");

start(manifest, { command });
