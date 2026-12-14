import { enableCompileCache } from "node:module";

enableCompileCache();

const { runTechniqueExamples } = await import("#/technique-examples-command.ts");

runTechniqueExamples();
