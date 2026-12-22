#!/usr/bin/env node
import { start } from "@r_masseater/node-repo/command";

import manifest from "#package.json" with { type: "json" };

const { listTaskPackages: command } = await import("#/list-task-packages/index.ts");

start(manifest, { command });
