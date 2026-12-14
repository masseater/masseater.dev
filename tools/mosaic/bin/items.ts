#!/usr/bin/env node
import { enableCompileCache } from "node:module";

enableCompileCache();

const { runItems } = await import("#/index.ts");

runItems();
