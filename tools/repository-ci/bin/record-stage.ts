#!/usr/bin/env node
import { enableCompileCache } from "node:module";

enableCompileCache();

const { runMain } = await import("@r_masseater/node-repo/node-main");
const { recordStage } = await import("#/record-stage/index.ts");

runMain("record-stage")(recordStage);
