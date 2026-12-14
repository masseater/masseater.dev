#!/usr/bin/env node
import { enableCompileCache } from "node:module";

enableCompileCache();

const { runMain } = await import("@r_masseater/node-repo/node-main");
const { findPersistRun } = await import("#/find-persist-run/index.ts");

runMain("find-persist-run")(findPersistRun);
