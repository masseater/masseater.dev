import { runMainWith } from "@r_masseater/masseater-utils/node-main";

import { resultsLayer } from "#/entities/bench/index.ts";
import { writeReport } from "#/features/report-bench/index.ts";

runMainWith({ serviceName: "ocr-bench-ja-rescore", services: resultsLayer })(writeReport);
