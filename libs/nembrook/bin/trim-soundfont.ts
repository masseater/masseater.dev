#!/usr/bin/env node
import { enableCompileCache } from "node:module";

enableCompileCache();

const { runTrimSoundfont } = await import("#/trim-soundfont-command.ts");

runTrimSoundfont();
