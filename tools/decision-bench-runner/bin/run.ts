import { enableCompileCache } from "node:module";

enableCompileCache();

const { runRun } = await import("#/run-command.ts");

runRun();
