import { enableCompileCache } from "node:module";

enableCompileCache();

const { runExposureCheck } = await import("#/exposure-check-command.ts");

runExposureCheck();
