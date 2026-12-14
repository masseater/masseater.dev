import { enableCompileCache } from "node:module";

enableCompileCache();

const { runJaMeasure } = await import("#/ja-measure-command.ts");

runJaMeasure();
