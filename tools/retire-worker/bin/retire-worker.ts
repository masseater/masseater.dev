import { enableCompileCache } from "node:module";

enableCompileCache();

const { runRetireWorker } = await import("#/retire-worker-command.ts");

runRetireWorker();
