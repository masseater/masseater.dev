import { enableCompileCache } from "node:module";

enableCompileCache();

const { runStandardSite } = await import("#/standard-site-command.ts");

runStandardSite();
