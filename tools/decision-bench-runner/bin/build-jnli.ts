import { enableCompileCache } from "node:module";

enableCompileCache();

const { runBuildJnli } = await import("#/build-jnli-command.ts");

runBuildJnli();
