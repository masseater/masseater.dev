import { enableCompileCache } from "node:module";

enableCompileCache();

const { runBuildRules } = await import("#/build-rules-command.ts");

runBuildRules();
