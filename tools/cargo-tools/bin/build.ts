import { enableCompileCache } from "node:module";

enableCompileCache();

const { runBuild } = await import("#/index.ts");

runBuild();
