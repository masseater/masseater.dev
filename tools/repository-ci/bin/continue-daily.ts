#!/usr/bin/env node
import { enableCompileCache } from "node:module";

enableCompileCache();

const { runMain } = await import("@r_masseater/node-repo/node-main");
const { continueDaily } = await import("#/continue-daily/index.ts");

runMain("continue-daily")(continueDaily);
