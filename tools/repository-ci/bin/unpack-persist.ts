#!/usr/bin/env node
import { start } from "@r_masseater/node-repo/command";

import manifest from "#package.json" with { type: "json" };

const { unpackPersist: command } = await import("#/archive-persist/index.ts");

start(manifest, { command });
