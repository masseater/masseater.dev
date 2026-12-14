import { enableCompileCache } from "node:module";

enableCompileCache();

const { runJaPrepare } = await import("#/ja-prepare-command.ts");

runJaPrepare();
