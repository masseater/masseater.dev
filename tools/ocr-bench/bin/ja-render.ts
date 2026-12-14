import { enableCompileCache } from "node:module";

enableCompileCache();

const { runJaRender } = await import("#/ja-render-command.ts");

runJaRender();
