import { enableCompileCache } from "node:module";

enableCompileCache();

const { runStandardSitePaths } = await import("#/standard-site-paths-command.ts");

runStandardSitePaths();
