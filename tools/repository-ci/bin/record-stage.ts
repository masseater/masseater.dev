#!/usr/bin/env node
import { start } from "@r_masseater/node-repo/command";

import manifest from "#package.json" with { type: "json" };

const { recordStage: command } = await import("#/record-stage/index.ts");

start(manifest, { command });
