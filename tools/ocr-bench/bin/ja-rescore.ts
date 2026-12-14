import { enableCompileCache } from "node:module";

enableCompileCache();

const { runMainWith } = await import("@r_masseater/node-repo/node-main");
const { resultsLayer } = await import("#/bench/index.ts");
const { writeReport } = await import("#/report-bench/index.ts");

runMainWith({ serviceName: "ocr-bench-ja-rescore", services: resultsLayer })(writeReport);
