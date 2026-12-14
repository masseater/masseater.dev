import { enableCompileCache } from "node:module";

enableCompileCache();

const { runStatus } = await import("#/status-command.ts");

runStatus();
