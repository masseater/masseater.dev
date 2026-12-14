import { enableCompileCache } from "node:module";

enableCompileCache();

const { runExtract } = await import("#/extract/index.ts");

runExtract();
