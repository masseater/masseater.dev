#!/usr/bin/env node
import { start } from "@r_masseater/node-repo/command";

import manifest from "#package.json" with { type: "json" };

const { findPersistRun: command } = await import("#/find-persist-run/index.ts");

start(manifest, { command });
