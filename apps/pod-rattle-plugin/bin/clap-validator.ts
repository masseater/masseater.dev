import { enableCompileCache } from "node:module";

enableCompileCache();

const { runClapValidator } = await import("#/clap-validator-command.ts");

runClapValidator();
