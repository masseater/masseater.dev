import { enableCompileCache } from "node:module";

enableCompileCache();

const { runHost } = await import("#/host-command.ts");

runHost();
