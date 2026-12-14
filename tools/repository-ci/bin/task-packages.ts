#!/usr/bin/env node
import { enableCompileCache } from "node:module";

enableCompileCache();

const { runMain } = await import("@r_masseater/node-repo/node-main");
const { listTaskPackages } = await import("#/list-task-packages/index.ts");

runMain("task-packages")(listTaskPackages);
