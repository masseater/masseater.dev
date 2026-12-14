import { enableCompileCache } from "node:module";

enableCompileCache();

const { runRender } = await import("#/render/index.ts");

runRender();
