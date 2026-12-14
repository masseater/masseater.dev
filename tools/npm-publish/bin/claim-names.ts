import { enableCompileCache } from "node:module";

enableCompileCache();

const { runClaimNames } = await import("#/claim-names-command.ts");

runClaimNames();
