import { runMainWith } from "@r_masseater/node-main";
import { Effect } from "effect";

import { resultsLayer } from "#/entities/bench/index.ts";
import { writeReport } from "#/features/report-bench/index.ts";

writeReport.pipe(
  Effect.scoped,
  runMainWith({ serviceName: "ocr-bench-ja-rescore", services: resultsLayer }),
);
