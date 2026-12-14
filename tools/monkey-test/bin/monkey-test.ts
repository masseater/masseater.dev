import { enableCompileCache } from "node:module";

enableCompileCache();

const { runMain } = await import("@r_masseater/node-repo/node-main");
const { monkeyTest } = await import("#/monkey-test.ts");

runMain("monkey-test")(monkeyTest);
