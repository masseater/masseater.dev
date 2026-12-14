#!/usr/bin/env node
import { enableCompileCache } from "node:module";

enableCompileCache();

const { runDeleteWorkers } = await import("#/delete-workers-command.ts");

runDeleteWorkers();
