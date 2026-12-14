#!/usr/bin/env node
import { enableCompileCache } from "node:module";

enableCompileCache();

const { runMain } = await import("@r_masseater/node-repo/node-main");
const { packPersist } = await import("#/archive-persist/index.ts");

runMain("pack-persist")(packPersist);
