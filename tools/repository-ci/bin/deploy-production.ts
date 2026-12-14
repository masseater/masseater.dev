#!/usr/bin/env node
import { enableCompileCache } from "node:module";

enableCompileCache();

const { runMain } = await import("@r_masseater/node-repo/node-main");
const { deployProduction } = await import("#/deploy-production/index.ts");

runMain("deploy-production")(deployProduction);
