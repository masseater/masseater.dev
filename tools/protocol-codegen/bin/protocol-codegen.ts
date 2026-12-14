import { enableCompileCache } from "node:module";

enableCompileCache();

const { runProtocolCodegen } = await import("#/protocol-codegen-command.ts");

runProtocolCodegen();
