#!/usr/bin/env node
import { enableCompileCache } from "node:module";

enableCompileCache();

const { runMain } = await import("@r_masseater/node-repo/node-main");
const { unpackPersist } = await import("#/archive-persist/index.ts");

runMain("unpack-persist")(unpackPersist);
