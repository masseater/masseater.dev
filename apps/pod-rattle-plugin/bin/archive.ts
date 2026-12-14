import { enableCompileCache } from "node:module";

enableCompileCache();

const { runArchive } = await import("#/archive-command.ts");

runArchive();
