import { enableCompileCache } from "node:module";

enableCompileCache();

const { runCodesign } = await import("#/codesign-command.ts");

runCodesign();
