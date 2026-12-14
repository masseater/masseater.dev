#!/usr/bin/env node
import { enableCompileCache } from "node:module";

enableCompileCache();

const { runPutSecret } = await import("#/put-secret-command.ts");

runPutSecret();
