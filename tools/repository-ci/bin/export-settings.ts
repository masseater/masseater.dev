#!/usr/bin/env node
import { start } from "@r_masseater/node-repo/command";

import manifest from "#package.json" with { type: "json" };

const { exportSettings: command } = await import("#/export-settings/index.ts");

start(manifest, { command });
