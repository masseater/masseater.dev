#!/usr/bin/env node
import { enableCompileCache, setSourceMapsSupport } from "node:module";

enableCompileCache();
setSourceMapsSupport(true, { nodeModules: true });

const { runMain } = await import("@r_masseater/node-repo/node-main");
const { Command } = await import("effect/cli");
const { watashi } = await import("./cli.ts");
const { VERSION } = await import("./version.ts");

watashi.pipe(Command.run({ version: VERSION }), runMain("watashi"));
