import { enableCompileCache } from "node:module";

enableCompileCache();

const { runD1Query } = await import("#/d1-query-command.ts");

runD1Query();
