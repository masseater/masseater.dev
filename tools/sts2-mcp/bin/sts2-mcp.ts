import { enableCompileCache } from "node:module";

enableCompileCache();

const { runSts2Mcp } = await import("#/sts2-mcp-command.ts");

runSts2Mcp();
