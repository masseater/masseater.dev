#!/usr/bin/env node
import { enableCompileCache } from "node:module";

enableCompileCache();

const { runMain } = await import("@r_masseater/node-repo/node-main");
const { Effect } = await import("effect");
const { lap } = await import("#/lap.ts");

lap.pipe(Effect.scoped, runMain("lap"));
