#!/usr/bin/env node
import { enableCompileCache } from "node:module";

enableCompileCache();

const { runWriteSongbook } = await import("#/write-songbook-command.ts");

runWriteSongbook();
