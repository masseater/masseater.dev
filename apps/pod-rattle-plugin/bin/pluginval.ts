import { enableCompileCache } from "node:module";

enableCompileCache();

const { runPluginval } = await import("#/pluginval-command.ts");

runPluginval();
