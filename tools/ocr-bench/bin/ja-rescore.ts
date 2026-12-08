import { runMainWith } from "@r_masseater/node-repo/node-main";

import { resultsLayer } from "#/bench/index.ts";
import { writeReport } from "#/report-bench/index.ts";

runMainWith({ serviceName: "ocr-bench-ja-rescore", services: resultsLayer })(writeReport);
