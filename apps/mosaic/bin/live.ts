#!/usr/bin/env node
import { enableCompileCache } from "node:module";

enableCompileCache();

const { runLive } = await import("#/live-command.ts");

runLive();
