import { enableCompileCache } from "node:module";

enableCompileCache();

const { runBundle } = await import("#/bundle-command.ts");

runBundle();
