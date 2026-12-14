#!/usr/bin/env node
import { enableCompileCache } from "node:module";

enableCompileCache();

const { runExportAllPck } = await import("#/export-all-pck-command.ts");

runExportAllPck();
