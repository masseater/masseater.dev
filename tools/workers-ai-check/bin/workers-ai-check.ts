import { enableCompileCache } from "node:module";

enableCompileCache();

const { runMain } = await import("@r_masseater/node-repo/node-main");
const { check } = await import("#/check.ts");

runMain("workers-ai-check")(check());
