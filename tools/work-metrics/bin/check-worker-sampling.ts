#!/usr/bin/env node
import { start } from "@r_masseater/node-repo/command";

import manifest from "#package.json" with { type: "json" };

const { checkWorkerSampling: command } = await import("#/check-worker-sampling/index.ts");

start(manifest, { command });
