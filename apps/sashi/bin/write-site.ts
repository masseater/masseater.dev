#!/usr/bin/env node
import { enableCompileCache } from "node:module";

enableCompileCache();

const { runWriteSite } = await import("#/write-site-command.ts");

runWriteSite();
